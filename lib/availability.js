import { DateTime } from 'luxon';
import { sql, ensureSchema } from './db.js';
import { getSettings } from './settings.js';

export { TZ, computeSlots } from './slots.js';
import { TZ, computeSlots } from './slots.js';

// Busy periods between two instants: confirmed bookings, live payment holds and blocked times.
export async function getBusy(from, to, db = sql()) {
  await ensureSchema();
  const f = new Date(from), t = new Date(to);
  const bookings = await db`select starts_at, ends_at from bookings
    where starts_at < ${t} and ends_at > ${f}
      and (status = 'confirmed' or (status = 'pending' and hold_expires_at > now()))`;
  const blocks = await db`select starts_at, ends_at from blocks where starts_at < ${t} and ends_at > ${f}`;
  return [...bookings, ...blocks].map((r) => ({ start: r.starts_at, end: r.ends_at }));
}

export async function slotsForDate(date, durationMins, db) {
  const settings = await getSettings();
  const day = DateTime.fromISO(date, { zone: TZ });
  const busy = await getBusy(day.startOf('day').toJSDate(), day.endOf('day').toJSDate(), db);
  return computeSlots({ date, durationMins, settings, busy });
}

// Days in the bookable window, each with how many start times are free.
export async function daysWithSlots(durationMins, count) {
  const settings = await getSettings();
  const n = Math.min(count || settings.maxDaysAhead, settings.maxDaysAhead + 1);
  const first = DateTime.now().setZone(TZ).startOf('day');
  const busy = await getBusy(first.toJSDate(), first.plus({ days: n }).toJSDate());
  const days = [];
  for (let i = 0; i < n; i++) {
    const d = first.plus({ days: i });
    const date = d.toISODate();
    days.push({ date, free: computeSlots({ date, durationMins, settings, busy }).length });
  }
  return days;
}
