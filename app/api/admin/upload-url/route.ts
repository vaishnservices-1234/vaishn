import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { assertAdmin } from '@/lib/admin-auth';
import { getStorageBucket, getSupabaseAdmin } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BodySchema = z.object({
  filename: z.string().min(1),
  contentType: z.string().min(1).optional(),
});

export async function POST(req: Request) {
  const auth = await assertAdmin();
  if ('error' in auth) return auth.error;

  try {
    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Filename is required.' }, { status: 400 });
    }

    const rawExt = parsed.data.filename.split('.').pop()?.toLowerCase() || 'jpg';
    const ext = ['jpg', 'jpeg', 'png', 'webp', 'avif'].includes(rawExt) ? rawExt : 'jpg';
    const objectPath = `products/${randomUUID()}.${ext}`;
    const bucket = getStorageBucket();
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUploadUrl(objectPath);

    if (error || !data) {
      return NextResponse.json({ error: error?.message || 'Unable to create upload URL.' }, { status: 500 });
    }

    const { data: pub } = supabase.storage.from(bucket).getPublicUrl(objectPath);

    return NextResponse.json({
      signedUrl: data.signedUrl,
      token: data.token,
      path: objectPath,
      publicUrl: pub.publicUrl,
    });
  } catch {
    return NextResponse.json({ error: 'Unable to create upload URL.' }, { status: 500 });
  }
}
