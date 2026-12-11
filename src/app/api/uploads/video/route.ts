import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { getCurrentUser } from '@/lib/session';
import { getStore } from '@/lib/store';
import { uploadSecurityAdapter } from '@/lib/providers/adapters';
import { createSupabaseAdminClient } from '@/lib/supabase/server';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });
  if (user.accountStatus !== 'active') return NextResponse.json({ error: 'ACCOUNT_SUSPENDED' }, { status: 403 });

  const formData = await req.formData().catch(() => null);
  const file = formData?.get('video');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'VIDEO_FILE_REQUIRED' }, { status: 400 });
  }

  const buffer = new Uint8Array(await file.arrayBuffer());
  const headerHex = Buffer.from(buffer.slice(0, 8)).toString('hex').toLowerCase();
  const scan = uploadSecurityAdapter.validateProblemVideo(file.type, file.size, headerHex);
  if (!scan.clean) {
    return NextResponse.json({ error: scan.reason ?? 'VIDEO_REJECTED' }, { status: 400 });
  }

  const id = `vid-${randomUUID().slice(0, 8)}`;
  const fileName = file.name || 'problem-video.mp4';

  const supabaseAdmin = createSupabaseAdminClient();
  if (supabaseAdmin) {
    const objectPath = `${user.id}/${id}-${fileName}`;
    await supabaseAdmin.storage.from('problem-videos').upload(objectPath, buffer, {
      contentType: file.type,
      upsert: false,
    });
  }

  getStore().problemVideos.set(id, {
    id,
    ownerId: user.id,
    mimeType: file.type,
    sizeBytes: file.size,
    fileName,
    data: buffer,
    createdAt: new Date().toISOString(),
  });

  return NextResponse.json({ ok: true, videoId: id, mimeType: file.type, sizeBytes: file.size }, { status: 201 });
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });

  const url = new URL(req.url);
  const id = url.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'VIDEO_ID_REQUIRED' }, { status: 400 });

  const store = getStore();
  const video = store.problemVideos.get(id);
  if (!video) return NextResponse.json({ error: 'VIDEO_NOT_FOUND' }, { status: 404 });

  const isStaff =
    user.aal === 'aal2' && user.roles.some((r) => ['support', 'super_admin'].includes(r));
  const isParticipantInBooking = Array.from(store.bookings.values()).some(
    (b) => b.problemVideoId === id && (b.customerId === user.id || b.professionalId === user.id)
  );

  if (video.ownerId !== user.id && !isParticipantInBooking && !isStaff) {
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
  }

  return new NextResponse(Buffer.from(video.data), {
    status: 200,
    headers: {
      'Content-Type': video.mimeType,
      'Content-Length': String(video.data.byteLength),
      'Cache-Control': 'private, no-store',
    },
  });
}
