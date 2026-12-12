import { sql, ensureSchema } from './db.js';

export const SLOTS = { hero: 'Main photo', detail: 'Round detail photo' };
// Each lash set can also have its own round reference photo, stored as set-<service id>.
export const isSlot = (slot) => Boolean(SLOTS[slot]) || /^set-[a-z0-9-]{1,60}$/.test(String(slot || ''));
export const MAX_BYTES = 3 * 1024 * 1024;

export function sniff(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.length > 12 && buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  return null;
}

// Version numbers let pages bust the browser cache after Bonita swaps a photo.
export async function photoVersions() {
  await ensureSchema();
  const rows = await sql()`select slot, extract(epoch from updated_at)::bigint as v from photos`;
  return Object.fromEntries(rows.map((r) => [r.slot, String(r.v)]));
}

export async function getPhoto(slot) {
  await ensureSchema();
  const [row] = await sql()`select mime, data from photos where slot = ${slot}`;
  return row || null;
}

export async function savePhoto(slot, mime, data) {
  await ensureSchema();
  await sql()`insert into photos (slot, mime, data, updated_at) values (${slot}, ${mime}, ${data}, now())
    on conflict (slot) do update set mime = excluded.mime, data = excluded.data, updated_at = now()`;
}

export async function deletePhoto(slot) {
  await ensureSchema();
  await sql()`delete from photos where slot = ${slot}`;
}
