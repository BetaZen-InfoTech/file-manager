import { redirect } from 'next/navigation';
import mongoose from 'mongoose';
import { getServerSession } from '@/lib/session-server';
import { Bucket } from '@/models/Bucket';
import { FileModel } from '@/models/File';
import VendorFiles from './client';

export const dynamic = 'force-dynamic';

export default async function VendorFilesPage() {
  const session = await getServerSession();
  if (!session) redirect('/login');
  if (['super_admin', 'platform_staff'].includes(session.user.role)) redirect('/admin');
  if (!session.vendor) return null;

  const vendorId = new mongoose.Types.ObjectId(session.vendor.id);
  // Count live files directly: the cached bucket counters include trashed files.
  const [buckets, totals] = await Promise.all([
    Bucket.find({ vendorId }).select('name').sort({ name: 1 }).lean(),
    FileModel.aggregate<{ _id: unknown; files: number; bytes: number }>([
      { $match: { vendorId, status: 'ready' } },
      { $group: { _id: '$bucketId', files: { $sum: 1 }, bytes: { $sum: '$sizeBytes' } } }
    ])
  ]);
  const byBucket = new Map(totals.map((t) => [String(t._id), t]));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-white">Files</h1>
        <p className="mt-1 text-sm text-gray-400">
          All your files in one place. Folders marked <span className="text-gray-300">bucket</span> are your live buckets and
          count toward your storage quota. Everything else here is your private server area, which{' '}
          <span className="text-gray-300">does not count toward the quota</span>.
        </p>
      </div>
      <VendorFiles
        buckets={buckets.map((b) => ({
          id: String(b._id),
          name: b.name,
          fileCount: byBucket.get(String(b._id))?.files || 0,
          storageBytes: byBucket.get(String(b._id))?.bytes || 0
        }))}
      />
    </div>
  );
}
