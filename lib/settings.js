import { sql, ensureSchema } from './db.js';

import { DEFAULT_SETTINGS, normalizeWhatsApp } from './settings-defaults.js';

export { DEFAULT_SETTINGS, normalizeWhatsApp };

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
  if (input.whatsapp !== undefined) {
    const w = normalizeWhatsApp(input.whatsapp);
    if (w === null) errors.push('Please enter the WhatsApp number as a UK mobile, for example 07700 900000, or with the country code.');
    else out.whatsapp = w;
  }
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
