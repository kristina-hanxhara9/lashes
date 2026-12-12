// In-browser stand-in for the server, used only by the preview build.
// Same slot rules as the real site, sample data, nothing is saved or charged.
import { DateTime } from 'luxon';
import { computeSlots, TZ } from '../lib/slots.js';
import { SEED } from '../lib/menu.js';
import { DEFAULT_SETTINGS, normalizeWhatsApp } from '../lib/settings-defaults.js';

let settings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
// Sample number from the UK range kept for drama and testing, so the preview button can be tried.
settings.whatsapp = '447700900000';
let services = [];
let sort = 0;
for (const c of SEED) for (const i of c.items) services.push({ ...i, category: c.id, desc: i.desc || '', incl: i.incl || [], policy: i.policy || '', sort: sort++, active: true });
const bookings = [];
const blocks = [];
let admin = false;
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

// Sample bookings so the studio page is not empty.
(function seedBookings() {
  const samples = [['Sample client A', 'hybrid-full', 2, '10:00'], ['Sample client B', 'russian-infill', 3, '13:00'], ['Sample client C', 'removal', 4, '09:30']];
  let d = DateTime.now().setZone(TZ).startOf('day');
  let added = 0;
  for (let i = 1; i < 14 && added < samples.length; i++) {
    const day = d.plus({ days: i });
    if (!(settings.hours[day.weekday] || []).length) continue;
    const [name, sid, , time] = samples[added++];
    const svc = services.find((s) => s.id === sid);
    const start = DateTime.fromISO(`${day.toISODate()}T${time}`, { zone: TZ });
    bookings.push({ id: uid(), service_name: svc.name, starts_at: start.toUTC().toISO(), ends_at: start.plus({ minutes: svc.mins }).toUTC().toISO(),
      name, email: 'client@example.com', phone: '07700 900000', notes: '', status: 'confirmed', price_pence: svc.price,
      deposit_pence: Math.min(settings.depositPence, svc.price), refunded: false, paid_online: true });
  }
})();

const busy = () => [
  ...bookings.filter((b) => b.status === 'confirmed').map((b) => ({ start: b.starts_at, end: b.ends_at })),
  ...blocks.map((b) => ({ start: b.starts_at, end: b.ends_at })),
];
const svcById = (id) => services.find((s) => s.id === id && s.active);
const res = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });

async function api(path, method, body) {
  const u = new URL(path, 'https://demo.local');
  const q = u.searchParams;
  const p = u.pathname;
  if (p === '/api/days') {
    const s = svcById(q.get('service'));
    if (!s) return res({ error: 'Unknown treatment.' }, 400);
    const first = DateTime.now().setZone(TZ).startOf('day');
    const days = [];
    for (let i = 0; i <= settings.maxDaysAhead; i++) {
      const date = first.plus({ days: i }).toISODate();
      days.push({ date, free: computeSlots({ date, durationMins: s.mins, settings, busy: busy() }).length });
    }
    return res({ days });
  }
  if (p === '/api/availability') {
    const s = svcById(q.get('service'));
    if (!s) return res({ error: 'Unknown treatment.' }, 400);
    return res({ date: q.get('date'), slots: computeSlots({ date: q.get('date'), durationMins: s.mins, settings, busy: busy() }) });
  }
  if (p === '/api/bookings' && method === 'POST') {
    const s = svcById(body.serviceId);
    if (!s) return res({ error: 'Please choose a treatment.' }, 400);
    const start = DateTime.fromISO(body.start);
    const ok = computeSlots({ date: start.setZone(TZ).toISODate(), durationMins: s.mins, settings, busy: busy() }).some((x) => x.start === start.toUTC().toISO());
    if (!ok) return res({ error: 'Sorry, that time has just been taken. Please choose another.' }, 409);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(body.email || ''))) return res({ error: 'Please enter a valid email address.' }, 400);
    bookings.push({ id: uid(), service_name: s.name, starts_at: start.toUTC().toISO(), ends_at: start.plus({ minutes: s.mins }).toUTC().toISO(),
      name: body.name, email: body.email, phone: body.phone, notes: body.notes || '', status: 'confirmed', price_pence: s.price,
      deposit_pence: Math.min(settings.depositPence, s.price), refunded: false, paid_online: true });
    await new Promise((r) => setTimeout(r, 700));
    return res({ confirmed: true });
  }
  if (p === '/api/admin/login') return body.password === 'demo' ? ((admin = true), res({ ok: true })) : res({ error: 'Wrong password. In this preview the password is demo.' }, 401);
  if (p === '/api/admin/logout') { admin = false; return res({ ok: true }); }
  if (p.startsWith('/api/admin/') && !admin) return res({ error: 'Please log in.' }, 401);
  if (p === '/api/admin/overview') {
    const sorted = [...bookings].sort((a, b) => a.starts_at.localeCompare(b.starts_at));
    return res({ bookings: sorted, blocks: [...blocks].sort((a, b) => a.starts_at.localeCompare(b.starts_at)), settings, stripe: true });
  }
  if (p === '/api/admin/blocks' && method === 'POST') {
    const s = DateTime.fromISO(`${body.date}T${body.start}`, { zone: TZ });
    const e = DateTime.fromISO(`${body.endDate || body.date}T${body.end}`, { zone: TZ });
    if (!s.isValid || !e.isValid || e <= s) return res({ error: 'Please choose a start before the end.' }, 400);
    blocks.push({ id: uid(), starts_at: s.toUTC().toISO(), ends_at: e.toUTC().toISO(), reason: body.reason || '' });
    return res({ ok: true });
  }
  if (p === '/api/admin/blocks' && method === 'DELETE') { const i = blocks.findIndex((b) => b.id === q.get('id')); if (i >= 0) blocks.splice(i, 1); return res({ ok: true }); }
  if (p === '/api/admin/bookings') {
    const b = bookings.find((x) => x.id === body.id);
    if (!b || b.status === 'cancelled') return res({ error: 'That booking is already cancelled.' }, 409);
    b.status = 'cancelled'; if (body.refund) b.refunded = true;
    return res({ ok: true, refunded: !!body.refund });
  }
  if (p === '/api/admin/services' && method === 'GET') return res({ services: [...services].sort((a, b) => a.sort - b.sort) });
  if (p === '/api/admin/services' && method === 'PUT') {
    const price = Math.round(Number(body.price) * 100);
    if (!String(body.name || '').trim()) return res({ error: 'Each service needs a name.' }, 400);
    if (body.price === '' || !Number.isFinite(price)) return res({ error: 'Enter a valid price.' }, 400);
    const incl = Array.isArray(body.incl) ? body.incl : String(body.incl || '').split('\n').map((t) => t.trim()).filter(Boolean);
    const data = { name: body.name.trim(), category: body.category, mins: Number(body.mins), price, desc: body.desc || '', incl, policy: body.policy || '', sort: Number(body.sort) || 0, active: body.active !== false };
    const ex = services.find((s) => s.id === body.id);
    if (ex) Object.assign(ex, data); else services.push({ id: uid(), ...data });
    window.dispatchEvent(new Event('demo-services'));
    return res({ ok: true });
  }
  if (p === '/api/admin/settings') { const w = normalizeWhatsApp(body.whatsapp); if (w === null) return res({ error: 'Please enter the WhatsApp number as a UK mobile, for example 07700 900000, or with the country code.' }, 400); settings = { ...settings, ...body, whatsapp: w }; window.dispatchEvent(new Event('demo-services')); return res({ settings }); }
  if (p === '/api/admin/photos') return res({ error: 'Photo uploads work on the live site. This preview does not store photos.' }, 400);
  return res({ error: 'Not available in the preview.' }, 404);
}

export function installMock() {
  const real = window.fetch.bind(window);
  window.fetch = async (input, opts = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    if (!url.startsWith('/api/')) return real(input, opts);
    let body = {};
    try { body = opts.body ? JSON.parse(opts.body) : {}; } catch { body = {}; }
    return api(url, (opts.method || 'GET').toUpperCase(), body);
  };
}

export function currentCategories() {
  const names = { full: 'Full sets', infill: 'Infills', other: 'Mini fill and removal' };
  return Object.entries(names).map(([id, name]) => ({ id, name, items: services.filter((s) => s.category === id && s.active).sort((a, b) => a.sort - b.sort) })).filter((c) => c.items.length);
}
export const getSettings = () => settings;
