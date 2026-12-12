import { getPhoto, isSlot } from '@/lib/photos';

export const dynamic = 'force-dynamic';

export async function GET(req, { params }) {
  const { slot } = await params;
  if (!isSlot(slot)) return new Response('Not found', { status: 404 });
  const p = await getPhoto(slot);
  if (!p) return new Response('Not found', { status: 404 });
  const versioned = new URL(req.url).searchParams.has('v');
  return new Response(p.data, {
    headers: {
      'content-type': p.mime,
      'cache-control': versioned ? 'public, max-age=31536000, immutable' : 'public, max-age=60',
      'x-content-type-options': 'nosniff',
    },
  });
}
