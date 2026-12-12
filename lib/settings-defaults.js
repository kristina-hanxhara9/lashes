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
  // WhatsApp number in international form without the plus, for example 447700900000. Empty hides the button.
  whatsapp: '',
};


// Turns 07700 900000, +44 7700 900000 or 0044... into 447700900000. Empty stays empty; nonsense gives null.
export function normalizeWhatsApp(v) {
  let p = String(v ?? '').replace(/[\s()+-]/g, '');
  if (!p) return '';
  if (p.startsWith('00')) p = p.slice(2);
  if (/^07\d{9}$/.test(p)) p = '44' + p.slice(1);
  return /^[1-9]\d{7,14}$/.test(p) ? p : null;
}
