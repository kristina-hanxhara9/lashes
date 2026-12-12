import { DateTime } from 'luxon';
import { sql, ensureSchema } from './db.js';
import { getSettings } from './settings.js';

export const TZ = 'Europe/London';

// Pure slot calculation, kept free of the database so it can be tested.
// busy: list of {start: DateTime|Date, end: DateTime|Date}
export function computeSlots({ date, durationMins, settings, busy, now }) {
  const day = DateTime.fromISO(date, { zone: TZ });
  if (!day.isValid) return [];
  const nowDt = now ? DateTime.fromJSDate(new Date(now)).setZone(TZ) : DateTime.now().setZone(TZ);
  const earliest = nowDt.plus({ hours: settings.minNoticeHours });
  const latestDay = nowDt.startOf('day').plus({ days: settings.maxDaysAhead });
  if (day.startOf('day') > latestDay) return [];
  const ranges = settings.hours[day.weekday] || settings.hours[String(day.weekday)] || [];
  const busyMs = busy.map((b) => [toMs(b.start), toMs(b.end)]);
  const slots = [];
  for (const [open, close] of ranges) {
    const o = DateTime.fromISO(`${date}T${open}`, { zone: TZ });
    const c = DateTime.fromISO(`${date}T${close}`, { zone: TZ });
    for (let s = o; s.plus({ minutes: durationMins }) <= c; s = s.plus({ minutes: settings.slotStepMins })) {
      if (s < earliest) continue;
      const a = s.toMillis(), z = s.plus({ minutes: durationMins }).toMillis();
      if (busyMs.some(([bs, be]) => a < be && z > bs)) continue;
      slots.push({ time: s.toFormat('HH:mm'), start: s.toUTC().toISO() });
    }
  }
  return slots;
}

function toMs(v) {
  if (DateTime.isDateTime(v)) return v.toMillis();
  return new Date(v).getTime();
}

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
