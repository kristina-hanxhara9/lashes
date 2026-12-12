import crypto from 'node:crypto';
import { sql, ensureSchema } from '@/lib/db';
import { notifyReminder } from '@/lib/notify';
import { json, handle } from '@/lib/http';

export const dynamic = 'force-dynamic';

// Called once an hour by a scheduler. Sends one reminder per booking, about a day before.
export async function GET(req) {
  return handle(async () => {
    const want = process.env.CRON_SECRET;
    const got = (req.headers.get('authorization') || '').replace(/^Bearer /, '') || new URL(req.url).searchParams.get('key') || '';
    const ok = want && got.length === want.length && crypto.timingSafeEqual(Buffer.from(got), Buffer.from(want));
    if (!ok) return json({ error: 'Not allowed.' }, 401);
    await ensureSchema();
    const due = await sql()`update bookings set reminder_sent_at = now()
      where status = 'confirmed' and reminder_sent_at is null
        and starts_at > now() + interval '2 hours' and starts_at <= now() + interval '26 hours'
      returning *`;
    for (const b of due) await notifyReminder(b);
    return json({ sent: due.length });
  });
}
