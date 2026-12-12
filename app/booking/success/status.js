'use client';
import { useEffect, useState } from 'react';
import { Tweezers } from '../../decor';

const gbp = (p) => '£' + (p / 100).toFixed(p % 100 ? 2 : 0);

export default function Status({ sessionId }) {
  const [b, setB] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    let tries = 0, stop = false;
    const check = async () => {
      try {
        const r = await fetch(`/api/bookings/status?session_id=${encodeURIComponent(sessionId)}`, { cache: 'no-store' });
        const j = await r.json();
        if (!r.ok) { setErr(j.error || 'We could not find this booking.'); return; }
        setB(j);
        if (j.status === 'pending' && ++tries < 15 && !stop) setTimeout(check, 2000);
      } catch { if (++tries < 15 && !stop) setTimeout(check, 2000); }
    };
    check();
    return () => { stop = true; };
  }, [sessionId]);

  if (err) return <div className="card"><h3>Booking not found</h3><p>{err}</p><a className="btn" href="/#book">Back to booking</a></div>;
  if (!b || b.status === 'pending') return <div className="card" role="status"><h3>Confirming your payment…</h3><p className="muted">This only takes a moment.</p></div>;
  if (b.status === 'confirmed') return (
    <div className="card" role="status">
      <Tweezers className="placing done-tweezers" />
      <span className="label" style={{ color: 'var(--sage-d)' }}>Booking confirmed</span>
      <h3>See you soon, {b.name.split(' ')[0]}</h3>
      <div className="summary">
        <div><span>{b.service}</span><b>{gbp(b.price)}</b></div>
        <div><span>When</span><span>{b.when}</span></div>
        {b.deposit > 0 && <div><span>Deposit paid</span><b>{gbp(b.deposit)}</b></div>}
        {b.price > b.deposit && <div><span>To pay at your appointment</span><b>{gbp(b.price - b.deposit)}</b></div>}
      </div>
      <p className="muted">Stripe has emailed your receipt. Please arrive with clean lashes and no eye makeup.</p>
      <a className="btn ghost" href="/">Back to home</a>
    </div>
  );
  return (
    <div className="card" role="alert">
      <h3>That time was no longer free</h3>
      <p>Your payment did not complete in time and the slot was taken. {b.status === 'conflict' ? 'Your deposit has been refunded in full.' : 'You have not been charged.'} Please choose another time.</p>
      <a className="btn" href="/#book">Choose another time</a>
    </div>
  );
}
