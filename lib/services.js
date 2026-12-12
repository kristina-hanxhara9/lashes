import { sql, ensureSchema } from './db.js';

// Bonita's starting menu, copied into the database the first time the site runs.
// After that she edits services from her account page. Prices are in pence, durations in minutes.
const prep = [
  'A brief consultation to discuss your desired look',
  'A lash bath and full lash prep to cleanse and prepare the natural lashes',
];
const infill = [
  'A lash bath to thoroughly cleanse the lashes',
  'Removal of any outgrown lashes before filling the set',
  'A full infill service to refresh and maintain your lashes',
];

export const SEED = [
  {
    id: 'full',
    name: 'Full sets',
    items: [
      { id: 'hybrid-full', name: 'Hybrid Full Set', mins: 180, price: 6000, desc: 'A mix of classic and volume lashes for a soft, full look. The perfect in between.', incl: prep },
      { id: 'light-volume-full', name: 'Light Volume Full Set', mins: 180, price: 6500, desc: 'A mix of classic and volume lashes for a soft, fluffy finish with extra fullness. More definition than a hybrid, without a full Russian look.', incl: prep },
      { id: 'angel-full', name: 'Angel Set', mins: 180, price: 6500, desc: 'A soft, lightweight set using narrow fans for a natural, airy finish with subtle definition. Perfect if you prefer a more natural look.', incl: prep },
      { id: 'wispy-full', name: 'Wispy Set', mins: 180, price: 6500, desc: 'A textured set using semi closed fans and longer lashes for a soft, wispy finish with added length and light definition.', incl: ['A lash bath to cleanse before application', 'An eye assessment before your set is mapped'] },
      { id: 'anime-full', name: 'Anime Set', mins: 180, price: 7000, desc: 'Defined spikes across the eye with shorter fans in between for a bold, separated finish.', incl: prep },
      { id: 'russian-full', name: 'Russian Volume Full Set', mins: 180, price: 7000, desc: 'Dense, fluffy lashes made with lightweight volume fans. Perfect for a bold, full glam look.', incl: prep },
    ],
  },
  {
    id: 'infill',
    name: 'Infills',
    items: [
      { id: 'hybrid-infill', name: 'Hybrid Infill', mins: 90, price: 4500, incl: infill },
      { id: 'light-volume-infill', name: 'Light Volume Infill', mins: 90, price: 5000, incl: infill },
      { id: 'angel-infill', name: 'Angel Infill', mins: 100, price: 5000, incl: infill },
      { id: 'wispy-infill', name: 'Wispy Infill', mins: 100, price: 5000, incl: infill },
      { id: 'anime-infill', name: 'Anime Infill', mins: 100, price: 5500, incl: infill },
      { id: 'russian-infill', name: 'Russian Volume Infill', mins: 120, price: 5500, incl: infill },
    ],
  },
  {
    id: 'other',
    name: 'Mini fill and removal',
    items: [
      { id: 'mini-fill', name: 'Mini Fill', mins: 60, price: 3500, desc: 'A quick top up to keep your set looking full.', policy: 'Mini fills are only available within 10 days of your previous lash appointment. After 10 days, please book a full infill instead.' },
      { id: 'removal', name: 'Lash Removal', mins: 30, price: 1500, desc: 'A gentle, safe process to remove lash extensions without damaging your natural lashes.' },
    ],
  },
];

export const CATEGORY_NAMES = { full: 'Full sets', infill: 'Infills', other: 'Mini fill and removal' };

const fromRow = (r) => ({
  id: r.id, category: r.category, name: r.name, mins: r.mins, price: r.price_pence,
  desc: r.description || '', incl: r.includes || [], policy: r.policy || '', sort: r.sort, active: r.active,
});

let seeded;
async function seed() {
  await ensureSchema();
  if (!seeded) {
    seeded = (async () => {
      const db = sql();
      const [{ n }] = await db`select count(*)::int as n from services`;
      if (n) return;
      let sort = 0;
      for (const c of SEED) for (const i of c.items) {
        await db`insert into services (id, category, name, mins, price_pence, description, includes, policy, sort)
          values (${i.id}, ${c.id}, ${i.name}, ${i.mins}, ${i.price}, ${i.desc || ''}, ${db.json(i.incl || [])}, ${i.policy || ''}, ${sort++})
          on conflict (id) do nothing`;
      }
    })().catch((e) => { seeded = undefined; throw e; });
  }
  return seeded;
}

export async function listServices({ all = false } = {}) {
  await seed();
  const rows = all
    ? await sql()`select * from services order by sort, name`
    : await sql()`select * from services where active order by sort, name`;
  return rows.map(fromRow);
}

export async function getCategories() {
  const services = await listServices();
  return Object.entries(CATEGORY_NAMES)
    .map(([id, name]) => ({ id, name, items: services.filter((s) => s.category === id) }))
    .filter((c) => c.items.length);
}

export async function getService(id) {
  if (typeof id !== 'string' || !id) return null;
  await seed();
  const [r] = await sql()`select * from services where id = ${id} and active`;
  return r ? fromRow(r) : null;
}

export function validateService(b) {
  const errors = [];
  const name = String(b.name || '').trim();
  const mins = Number(b.mins), price = Math.round(Number(b.price) * 100);
  if (name.length < 2 || name.length > 80) errors.push('Each service needs a name.');
  if (!CATEGORY_NAMES[b.category]) errors.push('Choose a category.');
  if (!Number.isInteger(mins) || mins < 5 || mins > 600) errors.push('Length must be between 5 and 600 minutes.');
  if (b.price === '' || b.price == null || !Number.isFinite(price) || price < 0 || price > 100000) errors.push('Enter a valid price.');
  const incl = (Array.isArray(b.incl) ? b.incl : String(b.incl || '').split('\n')).map((t) => String(t).trim()).filter(Boolean).slice(0, 12);
  return {
    errors,
    service: {
      name, category: b.category, mins, price,
      desc: String(b.desc || '').trim().slice(0, 600), incl, policy: String(b.policy || '').trim().slice(0, 400),
      active: b.active !== false, sort: Number.isInteger(Number(b.sort)) ? Number(b.sort) : 0,
    },
  };
}

export async function saveService(id, s) {
  await seed();
  const db = sql();
  const newId = id || (s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) + '-' + Math.random().toString(36).slice(2, 6));
  const [row] = await db`insert into services (id, category, name, mins, price_pence, description, includes, policy, sort, active)
    values (${newId}, ${s.category}, ${s.name}, ${s.mins}, ${s.price}, ${s.desc}, ${db.json(s.incl)}, ${s.policy}, ${s.sort}, ${s.active})
    on conflict (id) do update set category = excluded.category, name = excluded.name, mins = excluded.mins,
      price_pence = excluded.price_pence, description = excluded.description, includes = excluded.includes,
      policy = excluded.policy, sort = excluded.sort, active = excluded.active
    returning *`;
  return fromRow(row);
}

export function formatMins(mins) {
  const h = Math.floor(mins / 60), m = mins % 60;
  const hs = h ? `${h} hour${h > 1 ? 's' : ''}` : '';
  const ms = m ? `${m} minutes` : '';
  return [hs, ms].filter(Boolean).join(' ');
}

export function formatGBP(pence) {
  return '£' + (pence / 100).toFixed(pence % 100 ? 2 : 0);
}
