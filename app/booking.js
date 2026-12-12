'use client';
import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import SetPhoto from './set-photo';
import { Tweezers, Loading } from './decor';

const gbp = (p) => '£' + (p / 100).toFixed(p % 100 ? 2 : 0);
const dur = (m) => {
  const h = Math.floor(m / 60), r = m % 60;
  return [h ? `${h} hour${h > 1 ? 's' : ''}` : '', r ? `${r} minutes` : ''].filter(Boolean).join(' ');
};
const dayParts = (iso) => {
  const d = new Date(iso + 'T12:00:00');
  return {
    wd: d.toLocaleDateString('en-GB', { weekday: 'short' }),
    n: d.getDate(),
    mo: d.toLocaleDateString('en-GB', { month: 'short' }),
    long: d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }),
  };
};

export default function Booking({ categories, deposit }) {
  const [cat, setCat] = useState(categories[0].id);
  const [svcId, setSvcId] = useState(categories[0].items[0].id);
  const [days, setDays] = useState(null);
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState(null);
  const [slot, setSlot] = useState('');
  const [form, setForm] = useState({ name: '', email: '', phone: '', notes: '' });
  const [policy, setPolicy] = useState(false);
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [tried, setTried] = useState(false);

  const all = useMemo(() => categories.flatMap((c) => c.items), [categories]);
  const svc = all.find((s) => s.id === svcId);
  const items = categories.find((c) => c.id === cat).items;
  const dep = Math.min(deposit, svc.price);

  const loadDays = useCallback(async () => {
    try {
      const r = await fetch(`/api/days?service=${svcId}`, { cache: 'no-store' });
      const j = await r.json();
      if (r.ok) setDays(j.days); else setDays([]);
    } catch { /* keep last good list */ }
  }, [svcId]);

  const loadSlots = useCallback(async () => {
    if (!date) return;
    try {
      const r = await fetch(`/api/availability?service=${svcId}&date=${date}`, { cache: 'no-store' });
      const j = await r.json();
      if (r.ok) {
        setSlots(j.slots);
        setSlot((cur) => (cur && !j.slots.some((s) => s.start === cur) ? '' : cur));
      }
    } catch { /* ignore */ }
  }, [svcId, date]);

  // Availability changes as other people book or Bonita blocks time: refresh it regularly.
  useEffect(() => { setDays(null); loadDays(); }, [loadDays]);
  useEffect(() => { setSlots(null); loadSlots(); }, [loadSlots]);
  useEffect(() => {
    const tick = () => { if (document.visibilityState === 'visible') { loadDays(); loadSlots(); } };
    const id = setInterval(tick, 20000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick); };
  }, [loadDays, loadSlots]);

  useEffect(() => {
    if (days && !date) {
      const first = days.find((d) => d.free > 0);
      if (first) setDate(first.date);
    }
    if (days && date && !days.some((d) => d.date === date && d.free > 0)) {
      setSlot('');
    }
  }, [days, date]);

  const cardRef = useRef(null);
  // On a phone the details card sits under the list, so bring it into view after a tap.
  const showCard = () => requestAnimationFrame(() => { const el = cardRef.current; if (el && el.getBoundingClientRect().top > window.innerHeight * 0.5) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  const pickService = (id) => { setSvcId(id); setSlot(''); setDate(''); setError(''); setPolicy(false); };
  const pickCat = (c) => { setCat(c.id); pickService(c.items[0].id); };
  const setField = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const chosen = slots?.find((s) => s.start === slot);
  const problems = {
    name: form.name.trim().length < 2 ? 'Please enter your full name.' : '',
    phone: !/^[+\d][\d\s()-]{6,19}$/.test(form.phone.trim()) ? 'Please enter a phone number we can reach you on.' : '',
    email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) ? 'Please enter a valid email address.' : '',
    policy: svc.policy && !policy ? 'Please confirm the mini fill policy.' : '',
    terms: !terms ? 'Please tick to agree before booking.' : '',
  };
  const ready = chosen && !Object.values(problems).some(Boolean);
  const show = (k) => (tried && problems[k] ? <span className="fielderr" id={`err-${k}`}>{problems[k]}</span> : null);

  async function submit(e) {
    e.preventDefault();
    setTried(true);
    if (!ready || busy) {
      const first = ['name', 'phone', 'email'].find((k) => problems[k]);
      if (first) document.getElementById(`bk-${first}`)?.focus();
      return;
    }
    setBusy(true); setError('');
    try {
      const r = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ serviceId: svcId, start: slot, ...form, policyAccepted: policy, termsAccepted: terms }),
      });
      const j = await r.json();
      if (!r.ok) {
        setError(j.error || 'Something went wrong.');
        if (r.status === 409) { setSlot(''); loadSlots(); loadDays(); }
        setBusy(false);
        return;
      }
      if (j.url) { window.location.href = j.url; return; }
      setDone(true); setBusy(false); loadDays(); loadSlots();
    } catch {
      setError('Could not reach the booking system. Please check your connection and try again.');
      setBusy(false);
    }
  }

  return (
    <section id="book" className="booking">
      <div className="wrap">
        <div className="bk-head">
          <div className="bk-title">
            <h2>Book an appointment</h2>
            <Tweezers className="reveal bk-tweezers" />
          </div>
          <p>Times shown are live. Each start time already allows for the full length of your treatment. Out of hours appointments are available on request, just <a href="https://ig.me/m/bonitalashes.xo" style={{ color: '#fbeef0' }}>message us on Instagram</a>.</p>
        </div>
        <div className="tabs" role="tablist">
          {categories.map((c) => (
            <button key={c.id} role="tab" className="tab" aria-selected={c.id === cat} onClick={() => pickCat(c)}>{c.name}</button>
          ))}
        </div>
        <div className="bk-grid">
          <div className="svc-list">
            {items.map((s) => (
              <button key={s.id} className="svc" aria-pressed={s.id === svcId} onClick={() => { pickService(s.id); showCard(); }}>
                <SetPhoto svc={s} />
                <span className="n"><b>{s.name}</b><span>{dur(s.mins)}</span></span>
                <span className="p">{gbp(s.price)}</span>
              </button>
            ))}
          </div>

          <form className="card" onSubmit={submit} noValidate ref={cardRef}>
            <div className="card-head">
              <SetPhoto key={svc.id} svc={svc} />
              <div>
                <h3>{svc.name}</h3>
                <span className="price">{gbp(svc.price)}</span>
                <span className="label muted" style={{ display: 'block' }}>{dur(svc.mins)}</span>
              </div>
            </div>
            {svc.desc && <p style={{ color: '#4a363c' }}>{svc.desc}</p>}
            {svc.policy && <p className="policy">{svc.policy}</p>}
            {svc.incl && (
              <div>
                <h4 className="label" style={{ margin: '0 0 6px', fontSize: 13 }}>Your appointment includes</h4>
                <ul className="incl">{svc.incl.map((t) => <li key={t}>{t}</li>)}</ul>
              </div>
            )}

            {done ? (
              <div className="step" role="status">
                <Tweezers className="placing done-tweezers" />
                <h4>You are booked in</h4>
                <p>Thank you, {form.name.split(' ')[0]}. Your {svc.name} is booked for {chosen ? `${dayParts(date).long} at ${chosen.time}` : 'your chosen time'}.</p>
                <button type="button" className="btn ghost" onClick={() => { setDone(false); setSlot(''); }}>Make another booking</button>
              </div>
            ) : (
              <>
                <div className="step">
                  <h4>Choose a day</h4>
                  {!days && <Loading>Loading free days…</Loading>}
                  {days && !days.some((d) => d.free > 0) && <p className="note">No free times for this treatment right now. Please message us on Instagram.</p>}
                  {days && days.some((d) => d.free > 0) && (
                    <div className="days">
                      {days.map((d) => {
                        const p = dayParts(d.date);
                        return (
                          <button type="button" key={d.date} className="day" disabled={!d.free} aria-pressed={d.date === date}
                            aria-label={`${p.long}${d.free ? '' : ', fully booked'}`} onClick={() => { setDate(d.date); setSlot(''); }}>
                            <small>{p.wd}</small><b>{p.n}</b><small>{p.mo}</small>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {date && (
                  <div className="step">
                    <h4>Choose a start time on {dayParts(date).long}</h4>
                    <p className="note">Your {svc.name} takes {dur(svc.mins)}, so only times with {dur(svc.mins)} free are shown.</p>
                    {!slots && <Loading>Loading times…</Loading>}
                    {slots && !slots.length && <p className="note">This day has just filled up. Please choose another day.</p>}
                    {slots && slots.length > 0 && (
                      <div className="times">
                        {slots.map((s) => (
                          <button type="button" key={s.start} className="time" aria-pressed={s.start === slot} onClick={() => setSlot(s.start)}>{s.time}</button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {chosen && (
                  <div className="step">
                    <h4>Your details</h4>
                    <div className="fields">
                      <label className="field">Full name <span className="req">required</span><input id="bk-name" autoComplete="name" value={form.name} onChange={setField('name')} required aria-required="true" aria-invalid={tried && !!problems.name} aria-describedby="err-name" />{show('name')}</label>
                      <label className="field">Phone <span className="req">required</span><input id="bk-phone" type="tel" autoComplete="tel" value={form.phone} onChange={setField('phone')} required aria-required="true" aria-invalid={tried && !!problems.phone} aria-describedby="err-phone" />{show('phone')}</label>
                      <label className="field full">Email <span className="req">required</span><input id="bk-email" type="email" autoComplete="email" value={form.email} onChange={setField('email')} required aria-required="true" aria-invalid={tried && !!problems.email} aria-describedby="err-email" />{show('email')}</label>
                      <label className="field full">Anything we should know (optional)<textarea id="bk-notes" value={form.notes} onChange={setField('notes')} maxLength={500} placeholder="Allergies, sensitive eyes, first time with extensions" /></label>
                    </div>
                    {svc.policy && (
                      <label className="check"><input type="checkbox" checked={policy} onChange={(e) => setPolicy(e.target.checked)} />My last lash appointment was within the last 10 days.</label>
                    )}
                    {svc.policy && show('policy')}
                    <label className="check"><input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
                      {dep > 0
                        ? `I agree to pay a ${gbp(dep)} deposit now${svc.price > dep ? `, with ${gbp(svc.price - dep)} to pay at my appointment` : ''}.`
                        : `I agree to pay ${gbp(svc.price)} at my appointment.`}
                    </label>
                    {show('terms')}
                    <div className="summary">
                      <div><span>{svc.name}</span><b>{gbp(svc.price)}</b></div>
                      <div><span>{dayParts(date).long}</span><span>{chosen.time}</span></div>
                      {dep > 0 && <div><span>Due today</span><b>{gbp(dep)}</b></div>}
                    </div>
                    {error && <p className="error" role="alert">{error}</p>}
                    <button className="pay" disabled={busy}>{busy ? 'One moment…' : dep > 0 ? `Pay ${gbp(dep)} and book` : 'Confirm booking'}</button>
                    <p className="note">Payments are handled securely by Stripe. You will be taken to Stripe to pay, then brought back here.</p>
                  </div>
                )}
                {!chosen && error && <p className="error" role="alert">{error}</p>}
              </>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}
