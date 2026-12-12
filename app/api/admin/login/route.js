import { checkPassword, setAdminCookie } from '@/lib/auth';
import { json, body } from '@/lib/http';

const tries = new Map();

export async function POST(req) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
  const now = Date.now();
  const t = (tries.get(ip) || []).filter((x) => now - x < 15 * 60000);
  if (t.length >= 8) return json({ error: 'Too many attempts. Try again in 15 minutes.' }, 429);
  const { password } = await body(req);
  if (!checkPassword(password)) {
    tries.set(ip, [...t, now]);
    return json({ error: 'Wrong password.' }, 401);
  }
  tries.delete(ip);
  await setAdminCookie();
  return json({ ok: true });
}
