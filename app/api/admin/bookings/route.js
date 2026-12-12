import { isAdmin } from '@/lib/auth';
import { sql, ensureSchema } from '@/lib/db';
import { stripe } from '@/lib/stripe';
import { json, handle, body } from '@/lib/http';
import { notifyCancelled } from '@/lib/notify';

export const dynamic = 'force-dynamic';

// Cancel a booking, optionally refunding the online deposit.
export async function POST(req) {
  return handle(async () => {
    if (!(await isAdmin())) return json({ error: 'Please log in.' }, 401);
    const { id, refund, notify } = await body(req);
    if (!/^[0-9a-f-]{36}$/i.test(String(id))) return json({ error: 'Unknown booking.' }, 400);
    await ensureSchema();
    const [b] = await sql()`update bookings set status = 'cancelled' where id = ${id} and status in ('confirmed', 'pending') returning *`;
    if (!b) return json({ error: 'That booking is already cancelled.' }, 409);
    let refunded = false;
    const s = stripe();
    if (refund && s && b.stripe_payment_intent && !b.refunded) {
      await s.refunds.create({ payment_intent: b.stripe_payment_intent });
      await sql()`update bookings set refunded = true where id = ${id}`;
      refunded = true;
    }
    if (notify !== false && b.status === 'cancelled' && new Date(b.starts_at) > new Date()) await notifyCancelled(b, refunded);
    return json({ ok: true, refunded });
  });
}
