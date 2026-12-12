import { NextResponse } from 'next/server';
import { BookingError } from './bookings.js';

export const json = (data, status = 200) =>
  NextResponse.json(data, { status, headers: { 'cache-control': 'no-store' } });

export async function handle(fn) {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof BookingError) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: 'Something went wrong. Please try again.' }, 500);
  }
}

export async function body(req) {
  try { return await req.json(); } catch { return {}; }
}
