import { DateTime } from 'luxon';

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

