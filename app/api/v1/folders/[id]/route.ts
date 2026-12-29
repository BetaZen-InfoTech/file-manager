import { NextRequest } from 'next/server';
import { dbConnect } from '@/lib/db';
import { authenticate } from '@/lib/auth';
import { can } from '@/lib/rbac';
import {
  badRequest,
  forbidden,
  jsonOk,
  notFound,
  safeParseJson,
  suspended,
  unauthorized,
  isObjectIdHex
} from '@/lib/http';
import { audit } from '@/lib/audit';
import { collectSubtree, folderFullPath } from '@/lib/folder-tree';
import { Folder } from '@/models/Folder';
import { FileModel } from '@/models/File';

export const runtime = 'nodejs';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const p = await authenticate(req);
  if (!p) return unauthorized();
  if (!p.vendorId) return forbidden();
  if (p.vendorStatus === 'suspended') return suspended();
  if (!can(p, 'folder:update', { vendorId: p.vendorId })) return forbidden();
  const body = (await safeParseJson(req)) as { name?: string; parentId?: string | null } | null;
  if (!body) return badRequest('invalid body');
  if (!isObjectIdHex(params.id)) return notFound('folder not found');
  await dbConnect();

  const folder = await Folder.findOne({ _id: params.id, vendorId: p.vendorId });
  if (!folder) return notFound('folder not found');

  // A folder's own full path = its parent-dir path + its name. Descendants store
  // their parent's full path in `path`, so any change to THIS folder's full path
  // (rename or move) must cascade to every descendant's `path`.
  const fullPath = (f: { path: string; name: string }) =>
    f.path === '/' ? `/${f.name}` : `${f.path}/${f.name}`;
  const oldFull = fullPath(folder);

  if (typeof body.name === 'string' && body.name.trim()) folder.name = body.name.trim();

  // move: set parent + recompute this folder's path (must stay in same bucket,
  // can't be moved into itself).
  if (body.parentId !== undefined) {
    if (body.parentId) {
      if (String(body.parentId) === String(folder._id)) return badRequest("can't move into itself");
      if (!isObjectIdHex(String(body.parentId))) return badRequest('invalid parentId');
      const parent = await Folder.findOne({
        _id: body.parentId,
        vendorId: p.vendorId,
        bucketId: folder.bucketId
      }).lean();
      if (!parent) return badRequest('target folder not found in this bucket');
      // Reject moving a folder into its own subtree — that creates a parentId
      // cycle and corrupts every descendant's path (unbounded tree walks later).
      const parentFull = parent.path === '/' ? `/${parent.name}` : `${parent.path}/${parent.name}`;
      if (parentFull === oldFull || parentFull.startsWith(oldFull + '/')) {
        return badRequest("can't move a folder into its own subtree");
      }
      folder.parentId = parent._id as any;
      folder.path = parentFull;
    } else {
      folder.parentId = null as any;
      folder.path = '/';
    }
  }

  await folder.save();

  // Cascade the path change to descendants so subtree-prefix logic (archive,
  // transfer manifest) stays correct.
  const newFull = fullPath(folder);
  if (newFull !== oldFull) {
    const siblings = await Folder.find({ vendorId: p.vendorId, bucketId: folder.bucketId });
    for (const d of siblings) {
      if (String(d._id) === String(folder._id)) continue;
      if (d.path === oldFull || d.path.startsWith(oldFull + '/')) {
        d.path = newFull + d.path.slice(oldFull.length);
        await d.save();
      }
    }
  }

  await audit(p, req, { action: 'folder.update', resourceType: 'folder', resourceId: String(folder._id) });
  return jsonOk(folder);
}

// DELETE → remove an EMPTY folder. With ?recursive=true, move every file in the
// folder and its subfolders to the trash first, then remove the whole subtree.
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const p = await authenticate(req);
  if (!p) return unauthorized();
  if (!p.vendorId) return forbidden();
  if (p.vendorStatus === 'suspended') return suspended();
  if (!can(p, 'folder:update', { vendorId: p.vendorId })) return forbidden();
  if (!isObjectIdHex(params.id)) return notFound('folder not found');
  await dbConnect();
  const folder = await Folder.findOne({ _id: params.id, vendorId: p.vendorId }).lean();
  if (!folder) return notFound('folder not found');
  const recursive = new URL(req.url).searchParams.get('recursive') === 'true';

  const all = await Folder.find({ vendorId: p.vendorId, bucketId: folder.bucketId })
    .select('_id name path parentId')
    .lean();
  const subtree = collectSubtree(all, String(folder._id));
  const ids = subtree.map((f) => f._id);
  const inSubtree = { vendorId: p.vendorId, folderId: { $in: ids } };

  let trashed = 0;
  if (recursive) {
    if (!can(p, 'file:delete', { vendorId: p.vendorId, bucketId: String(folder.bucketId) })) return forbidden();
    if (await FileModel.exists({ ...inSubtree, status: 'uploading' })) {
      return badRequest('An upload into this folder is still in progress');
    }
    const r = await FileModel.updateMany(
      { ...inSubtree, status: 'ready' },
      { $set: { status: 'trashed', deletedAt: new Date() } }
    );
    trashed = r.modifiedCount;
  } else {
    // Subfolders count as content: deleting only the parent would orphan them
    // (and every file inside), leaving them unreachable.
    const fileCount = await FileModel.countDocuments({ ...inSubtree, status: { $ne: 'trashed' } });
    if (fileCount > 0 || subtree.length > 1) return badRequest('Folder is not empty');
  }

  // Remember where trashed files lived so restore can rebuild the folders.
  if (await FileModel.exists({ ...inSubtree, status: 'trashed' })) {
    await FileModel.bulkWrite(
      subtree.map((f) => ({
        updateMany: {
          filter: { vendorId: folder.vendorId, folderId: f._id, status: 'trashed' },
          update: { $set: { trashedPath: folderFullPath(f) } }
        }
      })) as any
    );
  }
  await Folder.deleteMany({ _id: { $in: ids }, vendorId: p.vendorId });
  await audit(p, req, {
    action: 'folder.delete',
    resourceType: 'folder',
    resourceId: String(folder._id),
    meta: { name: folder.name, recursive, folders: ids.length, trashed }
  });
  return jsonOk({ ok: true, folders: ids.length, trashed });
}
