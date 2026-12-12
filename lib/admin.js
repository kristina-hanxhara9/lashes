import { DateTime } from 'luxon';
import { sql, ensureSchema } from './db.js';
import { TZ } from './availability.js';

export async function overview() {
  await ensureSchema();
  const since = DateTime.now().setZone(TZ).startOf('day').toJSDate();
  const bookings = await sql()`select id, service_name, starts_at, ends_at, name, email, phone, notes, status,
      price_pence, deposit_pence, refunded, stripe_payment_intent is not null as paid_online, created_at
    from bookings where ends_at >= ${since} and status in ('confirmed', 'pending', 'cancelled')
    order by starts_at limit 500`;
  const blocks = await sql()`select id, starts_at, ends_at, reason from blocks where ends_at >= ${since} order by starts_at limit 500`;
  return { bookings, blocks };
}

export function parseRange(date, start, end) {
  const s = DateTime.fromISO(`${date}T${start}`, { zone: TZ });
  const e = DateTime.fromISO(`${date}T${end}`, { zone: TZ });
  if (!s.isValid || !e.isValid || e <= s) return null;
  return { s: s.toJSDate(), e: e.toJSDate() };
}
