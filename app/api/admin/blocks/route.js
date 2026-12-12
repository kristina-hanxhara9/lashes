import { isAdmin } from '@/lib/auth';
import { parseRange } from '@/lib/admin';
import { sql, ensureSchema } from '@/lib/db';
import { json, handle, body } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  return handle(async () => {
    if (!(await isAdmin())) return json({ error: 'Please log in.' }, 401);
    const { date, start, end, endDate, reason } = await body(req);
    const r = parseRange(String(date || ''), String(start || '00:00'), String(end || '23:59'));
    let range = r;
    if (endDate && endDate !== date) {
      const a = parseRange(String(date), String(start || '00:00'), '23:59');
      const b = parseRange(String(endDate), '00:00', String(end || '23:59'));
      range = a && b && b.e > a.s ? { s: a.s, e: b.e } : null;
    }
    if (!range) return json({ error: 'Please choose a start before the end.' }, 400);
    await ensureSchema();
    const [row] = await sql()`insert into blocks (starts_at, ends_at, reason) values (${range.s}, ${range.e}, ${String(reason || '').slice(0, 120)}) returning *`;
    return json({ block: row });
  });
}

export async function DELETE(req) {
  return handle(async () => {
    if (!(await isAdmin())) return json({ error: 'Please log in.' }, 401);
    const id = new URL(req.url).searchParams.get('id') || '';
    if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: 'Unknown block.' }, 400);
    await sql()`delete from blocks where id = ${id}`;
    return json({ ok: true });
  });
}
