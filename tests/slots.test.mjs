import test from 'node:test';
import assert from 'node:assert/strict';
import { computeSlots } from '../lib/availability.js';
import { DEFAULT_SETTINGS, validateSettings } from '../lib/settings.js';
import { toE164 } from '../lib/notify.js';
import { makeToken, verifyToken } from '../lib/auth.js';

const now = '2026-06-01T08:00:00Z';
const settings = { ...DEFAULT_SETTINGS, minNoticeHours: 0 };

test('summer time: 09:00 London is 08:00 UTC', () => {
  const s = computeSlots({ date: '2026-06-02', durationMins: 180, settings, busy: [], now });
  assert.equal(s[0].time, '09:00');
  assert.equal(s[0].start, '2026-06-02T08:00:00.000Z');
  assert.equal(s.at(-1).time, '15:00');
});

test('winter time: 09:00 London is 09:00 UTC', () => {
  const s = computeSlots({ date: '2026-12-15', durationMins: 60, settings, busy: [], now: '2026-12-01T00:00:00Z' });
  assert.equal(s[0].start, '2026-12-15T09:00:00.000Z');
});

test('busy time removes overlapping starts only', () => {
  const busy = [{ start: '2026-06-02T09:00:00Z', end: '2026-06-02T10:00:00Z' }]; // 10:00 to 11:00 London
  const t = computeSlots({ date: '2026-06-02', durationMins: 60, settings, busy, now }).map((x) => x.time);
  assert.ok(t.includes('09:00'));
  assert.ok(!t.includes('09:30') && !t.includes('10:00') && !t.includes('10:30'));
  assert.ok(t.includes('11:00'));
});

test('closed days and notice period', () => {
  assert.equal(computeSlots({ date: '2026-06-07', durationMins: 60, settings, busy: [], now }).length, 0); // Sunday
  const s = computeSlots({ date: '2026-06-02', durationMins: 60, settings: { ...settings, minNoticeHours: 30 }, busy: [], now });
  assert.equal(s[0].time, '15:00'); // 08:00 UTC Monday + 30h = 15:00 London Tuesday
});

test('booking window limit', () => {
  assert.equal(computeSlots({ date: '2026-09-01', durationMins: 60, settings: { ...settings, maxDaysAhead: 30 }, busy: [], now }).length, 0);
});

test('settings validation', () => {
  assert.equal(validateSettings({ hours: { 2: [['18:00', '09:00']] } }).errors.length, 1);
  assert.equal(validateSettings({ depositPence: -5 }).errors.length, 1);
  assert.equal(validateSettings({ depositPence: 2500 }).settings.depositPence, 2500);
});

test('UK phone numbers', () => {
  assert.equal(toE164('07700 900123'), '+447700900123');
  assert.equal(toE164('+44 7700 900123'), '+447700900123');
  assert.equal(toE164('12'), null);
});

test('admin token signing', () => {
  process.env.ADMIN_PASSWORD = 'pw';
  const t = makeToken();
  assert.ok(verifyToken(t));
  assert.ok(!verifyToken(t.slice(0, -2) + 'xx'));
  assert.ok(!verifyToken(makeToken(Date.now() - 13 * 3600e3)));
});
