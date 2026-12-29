import { Folder } from '@/models/Folder';

/** A folder's own full path. `Folder.path` stores the PARENT's full path. */
export function folderFullPath(f: { path?: string | null; name: string }): string {
  return !f.path || f.path === '/' ? `/${f.name}` : `${f.path}/${f.name}`;
}

/**
 * Find-or-create every folder along `rel` ("a/b/c") inside a bucket and return
 * the id of the deepest one (null for the bucket root). Matches on the parent's
 * full path so existing folders are reused instead of duplicated.
 */
export async function ensureFolderPath(
  vendorId: string,
  bucketId: string,
  rel: string,
  cache: Map<string, string>,
  createdBy: any
): Promise<string | null> {
  const segs = rel.split('/').filter(Boolean);
  let parentId: string | null = null;
  let parentPath = '/';
  for (const seg of segs) {
    const full: string = parentPath === '/' ? `/${seg}` : `${parentPath}/${seg}`;
    const hit = cache.get(full);
    if (hit) {
      parentId = hit;
      parentPath = full;
      continue;
    }
    let folder = await Folder.findOne({ vendorId, bucketId, path: parentPath, name: seg });
    if (!folder) folder = await Folder.create({ vendorId, bucketId, name: seg, parentId, path: parentPath, createdBy });
    parentId = String(folder._id);
    cache.set(full, parentId);
    parentPath = full;
  }
  return parentId;
}

/**
 * A folder plus all of its descendants. Walks parentId links (not path prefixes)
 * and tracks visited ids, so a malformed path or a cycle can't escape or hang it.
 */
export function collectSubtree<T extends { _id: unknown; parentId?: unknown }>(all: T[], rootId: string): T[] {
  const children = new Map<string, T[]>();
  for (const f of all) {
    const k = f.parentId ? String(f.parentId) : '';
    const list = children.get(k);
    if (list) list.push(f);
    else children.set(k, [f]);
  }
  const root = all.find((f) => String(f._id) === rootId);
  if (!root) return [];
  const seen = new Set<string>([rootId]);
  const out: T[] = [root];
  for (let i = 0; i < out.length; i++) {
    for (const c of children.get(String(out[i]._id)) || []) {
      const id = String(c._id);
      if (seen.has(id)) continue;
      seen.add(id);
      out.push(c);
    }
  }
  return out;
}

/** Normalize a client-supplied relative directory. Returns null when unsafe. */
export function cleanRelativeDir(input: string): string | null {
  if (input.length > 1024 || input.includes('\0')) return null;
  const segs = input.replace(/\\/g, '/').split('/').filter(Boolean);
  if (segs.length > 50 || segs.some((s) => s === '.' || s === '..' || s.length > 255)) return null;
  return segs.join('/');
}
