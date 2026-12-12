'use client';
import { useEffect } from 'react';

export default function Release({ id }) {
  useEffect(() => {
    if (id) fetch('/api/bookings/release', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id }) }).catch(() => {});
  }, [id]);
  return null;
}
