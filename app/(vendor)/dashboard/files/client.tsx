'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import FsExplorer, { type BucketMount } from '@/components/FsExplorer';
import BucketFiles from '../buckets/[bid]/bucket-files';

// Buckets appear as folders at the root of the Files area. Opening one shows the
// live bucket contents (same data as the Buckets page), not a copy on disk.
export default function VendorFiles({ buckets }: { buckets: BucketMount[] }) {
  const router = useRouter();
  const [open, setOpen] = useState<BucketMount | null>(null);

  if (!open) return <FsExplorer apiBase="/api/v1/fs" buckets={buckets} onOpenBucket={setOpen} />;
  return (
    <div className="space-y-3">
      <button
        className="text-xs text-gray-400 hover:text-white hover:underline"
        onClick={() => {
          setOpen(null);
          router.refresh(); // pick up changed file counts
        }}
      >
        ← Files
      </button>
      <BucketFiles key={open.id} bucketId={open.id} rootLabel={open.name} />
    </div>
  );
}
