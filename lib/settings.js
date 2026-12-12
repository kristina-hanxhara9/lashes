import { sql, ensureSchema } from './db.js';

// Weekdays use ISO numbering: 1 Monday ... 7 Sunday. Each day holds a list of [open, close] ranges.
export const DEFAULT_SETTINGS = {
  hours: {
    1: [], 2: [['09:00', '18:00']], 3: [['09:00', '18:00']], 4: [['09:00', '18:00']],
    5: [['09:00', '18:00']], 6: [['09:00', '18:00']], 7: [],
  },
  depositPence: 2000,
  slotStepMins: 30,
  minNoticeHours: 12,
  maxDaysAhead: 60,
};

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export function validateSettings(input) {
  const out = { ...DEFAULT_SETTINGS };
  const errors = [];
  if (input.hours && typeof input.hours === 'object') {
    const hours = {};
    for (let d = 1; d <= 7; d++) {
      const ranges = Array.isArray(input.hours[d]) ? input.hours[d] : [];
      hours[d] = [];
      for (const r of ranges) {
        if (!Array.isArray(r) || !TIME.test(r[0]) || !TIME.test(r[1]) || r[0] >= r[1]) {
          errors.push(`Opening hours for day ${d} must be a start time before an end time.`);
          continue;
        }
        hours[d].push([r[0], r[1]]);
      }
    }
    out.hours = hours;
  }
  const int = (v, min, max, label, key) => {
    if (v === undefined) return;
    const n = Number(v);
    if (!Number.isInteger(n) || n < min || n > max) errors.push(`${label} must be a whole number from ${min} to ${max}.`);
    else out[key] = n;
  };
  int(input.depositPence, 0, 100000, 'Deposit', 'depositPence');
  int(input.slotStepMins, 5, 120, 'Slot step', 'slotStepMins');
  int(input.minNoticeHours, 0, 336, 'Minimum notice', 'minNoticeHours');
  int(input.maxDaysAhead, 1, 365, 'Days ahead', 'maxDaysAhead');
  return { settings: out, errors };
}

export async function getSettings() {
  await ensureSchema();
  const rows = await sql()`select value from settings where key = 'main'`;
  if (!rows.length) return DEFAULT_SETTINGS;
  return { ...DEFAULT_SETTINGS, ...rows[0].value };
}

export async function saveSettings(settings) {
  await ensureSchema();
  await sql()`insert into settings (key, value) values ('main', ${sql().json(settings)})
    on conflict (key) do update set value = excluded.value`;
}
