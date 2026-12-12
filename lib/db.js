import postgres from 'postgres';

const globalForDb = globalThis;

export function sql() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
  if (!globalForDb.__bonitaSql) {
    const local = /localhost|127\.0\.0\.1|host=\/|@\//.test(process.env.DATABASE_URL);
    globalForDb.__bonitaSql = postgres(process.env.DATABASE_URL, {
      max: 5,
      ssl: local ? false : 'require',
      idle_timeout: 20,
    });
  }
  return globalForDb.__bonitaSql;
}

export const SCHEMA = `
create extension if not exists pgcrypto;
create table if not exists settings (
  key text primary key,
  value jsonb not null
);
create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  service_id text not null,
  service_name text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  name text not null,
  email text not null,
  phone text not null,
  notes text not null default '',
  status text not null check (status in ('pending','confirmed','cancelled','expired')),
  price_pence integer not null,
  deposit_pence integer not null,
  stripe_session_id text unique,
  stripe_payment_intent text,
  refunded boolean not null default false,
  hold_expires_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists bookings_time_idx on bookings (starts_at, ends_at);
create table if not exists blocks (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  reason text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists blocks_time_idx on blocks (starts_at, ends_at);
alter table bookings add column if not exists reminder_sent_at timestamptz;
create table if not exists services (
  id text primary key,
  category text not null check (category in ('full','infill','other')),
  name text not null,
  mins integer not null check (mins between 5 and 600),
  price_pence integer not null check (price_pence >= 0),
  description text not null default '',
  includes jsonb not null default '[]',
  policy text not null default '',
  sort integer not null default 0,
  active boolean not null default true
);
create table if not exists photos (
  slot text primary key,
  mime text not null,
  data bytea not null,
  updated_at timestamptz not null default now()
);
`;

let ready;
export function ensureSchema() {
  if (!ready) {
    ready = sql().unsafe(SCHEMA).then(() => true, (e) => { ready = undefined; throw e; });
  }
  return ready;
}
