import { getBySession, confirmPaid, publicBooking, markRefunded } from '@/lib/bookings';
import { stripe } from '@/lib/stripe';
import { notifyConfirmed } from '@/lib/notify';
import { json, handle } from '@/lib/http';

export const dynamic = 'force-dynamic';

// Used by the success page. If the webhook is late, it checks Stripe directly.
export async function GET(req) {
  return handle(async () => {
    const id = new URL(req.url).searchParams.get('session_id') || '';
    if (!/^cs_[A-Za-z0-9_]+$/.test(id)) return json({ error: 'Unknown booking.' }, 404);
    let b = await getBySession(id);
    if (!b) return json({ error: 'Unknown booking.' }, 404);
    const s = stripe();
    if (b.status !== 'confirmed' && s) {
      const session = await s.checkout.sessions.retrieve(id);
      if (session.payment_status === 'paid') {
        const r = await confirmPaid(id, session.payment_intent);
        if (r.conflict && !r.booking.refunded && r.booking.stripe_payment_intent) {
          await s.refunds.create({ payment_intent: r.booking.stripe_payment_intent });
          await markRefunded(r.booking.id);
          return json({ ...publicBooking(r.booking), status: 'conflict' });
        }
        if (r.justConfirmed) await notifyConfirmed(r.booking);
        b = r.booking;
      }
    }
    return json(publicBooking(b));
  });
}
