import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db';
import { env } from '@/lib/env';
import { purgeTrashedFile } from '@/lib/purge';
import { FileModel } from '@/models/File';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  // Fail closed when the secret is unset — otherwise an empty header would equal
  // an empty configured secret and this destructive purge would run unauthenticated.
  if (!env.INTERNAL_CRON_SECRET || (req.headers.get('x-cron-secret') || '') !== env.INTERNAL_CRON_SECRET) {
    return new NextResponse('unauthorized', { status: 401 });
  }
  await dbConnect();
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const expired = await FileModel.find({
    status: 'trashed',
    deletedAt: { $lte: cutoff }
  }).lean();
  let purged = 0;
  for (const f of expired) {
    if (await purgeTrashedFile(f._id, f.vendorId)) purged += 1;
  }
  return NextResponse.json({ ok: true, purged });
}
