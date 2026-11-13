import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { DIRECTORY_TAG, fetchOwnSlug, lawyerTag } from '@/lib/api/server';

export const dynamic = 'force-dynamic';

/**
 * Called by the browser right after a signed-in advocate saves their profile or availability. Purges the shared
 * server-side copies of that advocate's public profile and of the directory, so clients see the change at once.
 * Only the caller's own pages can be purged: the slug comes from their session, never from the request.
 */
export async function POST() {
  const slug = await fetchOwnSlug();
  if (!slug) return NextResponse.json({ error: 'unauthenticated' }, { status: 401, headers: { 'Cache-Control': 'private, no-store' } });
  revalidateTag(lawyerTag(slug), { expire: 0 });
  revalidateTag(DIRECTORY_TAG, { expire: 0 });
  revalidatePath(`/lawyers/${slug}`);
  revalidatePath('/discover');
  return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'private, no-store' } });
}
