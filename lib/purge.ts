import { storage } from './storage';
import { invalidate as cacheInvalidate } from './cache';
import { decrementUsage } from './quota';
import { Bucket } from '@/models/Bucket';
import { FileModel } from '@/models/File';

/**
 * Permanently delete ONE trashed file: row, usage counters, stored bytes.
 * Returns false when it is no longer in the trash (restored / already purged).
 *
 * The row goes first, atomically, so concurrent purges can't double-count usage.
 * Dedup and copy let several rows share one object, so bytes are removed only
 * when NO row references them — trashed rows included, since they can still be
 * restored.
 */
export async function purgeTrashedFile(id: unknown, vendorId: unknown): Promise<boolean> {
  const f = await FileModel.findOneAndDelete({ _id: id, vendorId, status: 'trashed' } as any).lean();
  if (!f) return false;
  await decrementUsage(String(f.vendorId), f.sizeBytes, 1);
  await Bucket.updateOne({ _id: f.bucketId }, { $inc: { storageBytes: -f.sizeBytes, fileCount: -1 } });
  try {
    if (!(await FileModel.exists({ storageKey: f.storageKey }))) {
      await storage.deleteObject(f.storageKey);
      await cacheInvalidate(f.storageKey);
    }
    for (const t of f.thumbnails || []) {
      if (!(await FileModel.exists({ 'thumbnails.storageKey': t.storageKey }))) await storage.deleteObject(t.storageKey);
    }
  } catch (e) {
    console.error('purge: stored object not removed', f.storageKey, e);
  }
  return true;
}
