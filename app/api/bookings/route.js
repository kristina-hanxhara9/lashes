import { DateTime } from 'luxon';
import { validateRequest, createHold, attachSession, deleteHold, confirmUnpaid, HOLD_MINUTES } from '@/lib/bookings';
import { stripe, siteUrl } from '@/lib/stripe';
import { TZ } from '@/lib/availability';
import { json, handle, body } from '@/lib/http';
import { notifyConfirmed } from '@/lib/notify';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  return handle(async () => {
    const input = await validateRequest(await body(req));
    const s = stripe();
    if (!s && process.env.ALLOW_UNPAID_BOOKINGS !== 'true') {
      return json({ error: 'Online payment is not set up yet. Please message us on Instagram to book.' }, 503);
    }
    const booking = await createHold(input);
    if (booking.status === 'confirmed' || !s) {
      if (booking.status !== 'confirmed') await confirmUnpaid(booking.id);
      await notifyConfirmed(booking);
      return json({ confirmed: true });
    }
    const base = siteUrl(req);
    const when = DateTime.fromJSDate(booking.starts_at).setZone(TZ).toFormat("ccc d LLL yyyy, HH:mm");
    try {
      const session = await s.checkout.sessions.create({
        mode: 'payment',
        customer_email: booking.email,
        line_items: [{
          quantity: 1,
          price_data: {
            currency: 'gbp',
            unit_amount: booking.deposit_pence,
            product_data: {
              name: `${booking.service_name} ${booking.deposit_pence < booking.price_pence ? 'deposit' : ''}`.trim(),
              description: `${when}. Total price £${(booking.price_pence / 100).toFixed(2)}.`,
            },
          },
        }],
        metadata: { booking_id: booking.id },
        payment_intent_data: { metadata: { booking_id: booking.id } },
        expires_at: Math.floor(Date.now() / 1000) + HOLD_MINUTES * 60,
        success_url: `${base}/booking/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${base}/booking/cancelled?b=${booking.id}`,
      });
      await attachSession(booking.id, session.id);
      return json({ url: session.url });
    } catch (e) {
      await deleteHold(booking.id);
      throw e;
    }
  });
}
