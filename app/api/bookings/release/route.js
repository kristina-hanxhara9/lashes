import { releaseHold } from '@/lib/bookings';
import { stripe } from '@/lib/stripe';
import { json, handle, body } from '@/lib/http';

export const dynamic = 'force-dynamic';

// Frees the time straight away when someone leaves Stripe Checkout without paying.
export async function POST(req) {
  return handle(async () => {
    const { id } = await body(req);
    const row = await releaseHold(id);
    const s = stripe();
    if (row?.stripe_session_id && s) {
      try { await s.checkout.sessions.expire(row.stripe_session_id); } catch { /* already expired or paid */ }
    }
    return json({ ok: true });
  });
}
