import { DateTime } from 'luxon';
import { sql, ensureSchema } from './db.js';
import { getService } from './services.js';
import { getSettings } from './settings.js';
import { computeSlots, getBusy, TZ } from './availability.js';

export const HOLD_MINUTES = 30;

export class BookingError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

const EMAIL = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;

export async function validateRequest(body) {
  const b = body || {};
  const service = await getService(b.serviceId);
  if (!service) throw new BookingError('Please choose a treatment.');
  const start = DateTime.fromISO(String(b.start || ''), { zone: TZ });
  if (!start.isValid) throw new BookingError('Please choose a time.');
  const name = String(b.name || '').trim();
  const email = String(b.email || '').trim().toLowerCase();
  const phone = String(b.phone || '').trim();
  const notes = String(b.notes || '').trim();
  if (name.length < 2 || name.length > 80) throw new BookingError('Please enter your name.');
  if (!EMAIL.test(email) || email.length > 120) throw new BookingError('Please enter a valid email address.');
  if (!/^[+\d][\d\s()-]{6,19}$/.test(phone)) throw new BookingError('Please enter a valid phone number.');
  if (notes.length > 500) throw new BookingError('Please keep notes under 500 characters.');
  if (service.policy && b.policyAccepted !== true) throw new BookingError('Please confirm the mini fill policy.');
  if (b.termsAccepted !== true) throw new BookingError('Please accept the booking terms.');
  return { service, start, name, email, phone, notes };
}

// Reserves the slot inside a transaction so two people can never take the same time.
export async function createHold(input) {
  await ensureSchema();
  const settings = await getSettings();
  const { service, start, name, email, phone, notes } = input;
  const date = start.toISODate();
  const deposit = Math.min(settings.depositPence, service.price);
  return sql().begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtext('bonita-bookings'))`;
    const day = start.startOf('day');
    const busy = await getBusy(day.toJSDate(), day.endOf('day').toJSDate(), tx);
    const slots = computeSlots({ date, durationMins: service.mins, settings, busy });
    const iso = start.toUTC().toISO();
    if (!slots.some((s) => s.start === iso)) {
      throw new BookingError('Sorry, that time has just been taken. Please choose another.', 409);
    }
    const end = start.plus({ minutes: service.mins });
    const status = deposit > 0 ? 'pending' : 'confirmed';
    const [row] = await tx`insert into bookings
      (service_id, service_name, starts_at, ends_at, name, email, phone, notes, status, price_pence, deposit_pence, hold_expires_at)
      values (${service.id}, ${service.name}, ${start.toJSDate()}, ${end.toJSDate()}, ${name}, ${email}, ${phone}, ${notes},
        ${status}, ${service.price}, ${deposit}, ${status === 'pending' ? new Date(Date.now() + HOLD_MINUTES * 60000) : null})
      returning *`;
    return row;
  });
}

export async function attachSession(id, sessionId) {
  await sql()`update bookings set stripe_session_id = ${sessionId} where id = ${id}`;
}

export async function deleteHold(id) {
  await sql()`delete from bookings where id = ${id} and status = 'pending'`;
}

// Called from the Stripe webhook and the success page. Safe to call more than once.
// Returns { booking, conflict }. conflict is true when the hold had lapsed and the time
// was taken by someone else before payment finished; the caller should refund.
export async function confirmPaid(sessionId, paymentIntent) {
  await ensureSchema();
  return sql().begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtext('bonita-bookings'))`;
    const [b] = await tx`select * from bookings where stripe_session_id = ${sessionId} for update`;
    if (!b) return { booking: null, conflict: false };
    if (b.status === 'confirmed' || b.status === 'cancelled') return { booking: b, conflict: false };
    const clash = await tx`select 1 from bookings where id <> ${b.id} and starts_at < ${b.ends_at} and ends_at > ${b.starts_at}
        and (status = 'confirmed' or (status = 'pending' and hold_expires_at > now()))
      union all select 1 from blocks where starts_at < ${b.ends_at} and ends_at > ${b.starts_at} limit 1`;
    if (b.status === 'expired' && clash.length) {
      const [row] = await tx`update bookings set stripe_payment_intent = ${paymentIntent || null} where id = ${b.id} returning *`;
      return { booking: row, conflict: true };
    }
    const [row] = await tx`update bookings set status = 'confirmed', hold_expires_at = null,
        stripe_payment_intent = coalesce(${paymentIntent || null}, stripe_payment_intent)
      where id = ${b.id} returning *`;
    return { booking: row, conflict: false, justConfirmed: true };
  });
}

export async function markRefunded(id) {
  await sql()`update bookings set refunded = true where id = ${id}`;
}

export async function expireSession(sessionId) {
  await sql()`update bookings set status = 'expired' where stripe_session_id = ${sessionId} and status = 'pending'`;
}

export async function releaseHold(id) {
  if (!/^[0-9a-f-]{36}$/i.test(String(id))) return null;
  const [row] = await sql()`update bookings set status = 'expired' where id = ${id} and status = 'pending' returning stripe_session_id`;
  return row || null;
}

export async function getBySession(sessionId) {
  await ensureSchema();
  const [row] = await sql()`select * from bookings where stripe_session_id = ${sessionId}`;
  return row || null;
}

export function publicBooking(b) {
  if (!b) return null;
  const s = DateTime.fromJSDate(b.starts_at).setZone(TZ);
  return {
    status: b.status, service: b.service_name, name: b.name,
    when: s.toFormat("cccc d LLLL yyyy 'at' HH:mm"),
    deposit: b.deposit_pence, price: b.price_pence,
  };
}

// Only used when ALLOW_UNPAID_BOOKINGS is on and Stripe is not set up (testing, or pay in person).
export async function confirmUnpaid(id) {
  await sql()`update bookings set status = 'confirmed', hold_expires_at = null where id = ${id} and status = 'pending'`;
}
