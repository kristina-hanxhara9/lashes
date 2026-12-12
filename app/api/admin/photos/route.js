import { isAdmin } from '@/lib/auth';
import { savePhoto, deletePhoto, sniff, isSlot, MAX_BYTES } from '@/lib/photos';
import { json, handle } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  return handle(async () => {
    if (!(await isAdmin())) return json({ error: 'Please log in.' }, 401);
    const slot = new URL(req.url).searchParams.get('slot');
    if (!isSlot(slot)) return json({ error: 'Unknown photo.' }, 400);
    const buf = Buffer.from(await req.arrayBuffer());
    if (!buf.length || buf.length > MAX_BYTES) return json({ error: 'Photos must be under 3 MB.' }, 413);
    const mime = sniff(buf);
    if (!mime) return json({ error: 'Please upload a JPEG, PNG or WebP photo.' }, 415);
    await savePhoto(slot, mime, buf);
    return json({ ok: true });
  });
}

export async function DELETE(req) {
  return handle(async () => {
    if (!(await isAdmin())) return json({ error: 'Please log in.' }, 401);
    const slot = new URL(req.url).searchParams.get('slot');
    if (!isSlot(slot)) return json({ error: 'Unknown photo.' }, 400);
    await deletePhoto(slot);
    return json({ ok: true });
  });
}
