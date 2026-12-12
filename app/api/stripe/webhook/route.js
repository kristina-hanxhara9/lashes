import { confirmPaid, expireSession, markRefunded } from '@/lib/bookings';
import { stripe } from '@/lib/stripe';
import { notifyConfirmed } from '@/lib/notify';
import { json } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const s = stripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!s || !secret) return json({ error: 'Stripe is not configured.' }, 503);
  const raw = await req.text();
  let event;
  try {
    event = s.webhooks.constructEvent(raw, req.headers.get('stripe-signature'), secret);
  } catch {
    return json({ error: 'Invalid signature.' }, 400);
  }
  try {
    const session = event.data.object;
    if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
      if (session.payment_status === 'paid') {
        const r = await confirmPaid(session.id, session.payment_intent);
        if (r.conflict && r.booking && !r.booking.refunded && session.payment_intent) {
          await s.refunds.create({ payment_intent: session.payment_intent });
          await markRefunded(r.booking.id);
        }
        if (r.justConfirmed) await notifyConfirmed(r.booking);
      }
    } else if (event.type === 'checkout.session.expired' || event.type === 'checkout.session.async_payment_failed') {
      await expireSession(session.id);
    }
    return json({ received: true });
  } catch (e) {
    console.error(e);
    return json({ error: 'Webhook handling failed.' }, 500);
  }
}
