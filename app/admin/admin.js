'use client';
import { useCallback, useEffect, useState } from 'react';
import { LashArt } from '../set-photo';
import { Tweezers } from '../decor';

const TZ = 'Europe/London';
const gbp = (p) => '£' + (p / 100).toFixed(p % 100 ? 2 : 0);
const fmt = (iso, o) => new Date(iso).toLocaleString('en-GB', { timeZone: TZ, ...o });
const dayKey = (iso) => fmt(iso, { weekday: 'long', day: 'numeric', month: 'long' });
const hm = (iso) => fmt(iso, { hour: '2-digit', minute: '2-digit' });
const todayISO = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ });
const DAYS = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const CATS = { full: 'Full sets', infill: 'Infills', other: 'Mini fill and removal' };
// [id, full name, short name for the phone bar, icon path]
const TABS = [
  ['bookings', 'Bookings', 'Bookings', 'M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z'],
  ['block', 'Block time', 'Block', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM5.6 5.6l12.8 12.8'],
  ['services', 'Services and prices', 'Prices', 'M3 12V4h8l10 10-8 8L3 12zM7.5 7.5h.01'],
  ['photos', 'Photos', 'Photos', 'M4 7h3l2-3h6l2 3h3v13H4V7zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'],
  ['hours', 'Hours and settings', 'Hours', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2'],
];

async function api(url, opts = {}) {
  const r = await fetch(url, { cache: 'no-store', ...opts, headers: { 'content-type': 'application/json', ...(opts.headers || {}) } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || 'Something went wrong.'); e.status = r.status; throw e; }
  return j;
}

export default function Admin() {
  const [state, setState] = useState('loading');
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('bookings');
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    try { setData(await api('/api/admin/overview')); setState('in'); }
    catch (e) { if (e.status === 401) setState('out'); else setMsg(e.message); }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (state !== 'in') return;
    const id = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 20000);
    return () => clearInterval(id);
  }, [state, load]);

  const flash = (t) => { setMsg(t); setTimeout(() => setMsg(''), 3500); };

  if (state === 'loading') return <div className="simple"><p>Loading…</p></div>;
  if (state === 'out') return <Login onIn={load} />;

  return (
    <div className="wrap admin">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Your studio</h1>
        <div className="row">
          <a className="btn ghost" href="/" target="_blank" rel="noreferrer">View site</a>
          <button className="btn ghost" onClick={async () => { await api('/api/admin/logout', { method: 'POST' }); setState('out'); }}>Log out</button>
        </div>
      </div>
      {!data.stripe && <p className="policy">Stripe is not connected yet, so clients cannot pay online. Add the Stripe keys to switch on payments.</p>}
      <nav className="tabs admin-tabs" role="tablist" aria-label="Studio sections">
        {TABS.map(([id, name, short, icon]) => (
          <button key={id} role="tab" className="tab admin-tab" aria-selected={tab === id} aria-label={name} onClick={() => { setTab(id); window.scrollTo({ top: 0 }); }}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <span className="long">{name}</span><span className="short">{short}</span>
          </button>
        ))}
      </nav>
      {msg && <p className="summary toast" role="status">{msg}</p>}
      {tab === 'bookings' && <Bookings data={data} reload={load} flash={flash} />}
      {tab === 'block' && <Blocks data={data} reload={load} flash={flash} />}
      {tab === 'services' && <Services flash={flash} />}
      {tab === 'photos' && <Photos flash={flash} />}
      {tab === 'hours' && <Hours data={data} reload={load} flash={flash} />}
    </div>
  );
}

function Login({ onIn }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <div className="simple">
      <form className="card" onSubmit={async (e) => {
        e.preventDefault(); setBusy(true); setErr('');
        try { await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ password: pw }) }); onIn(); }
        catch (x) { setErr(x.message); setBusy(false); }
      }}>
        <span className="label" style={{ color: 'var(--plum)' }}>Bonita Lashes</span>
        <Tweezers className="placing login-tweezers" />
        <h3>Studio login</h3>
        <label className="field">Password<input id="admin-pw" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus /></label>
        {err && <p className="error" role="alert">{err}</p>}
        <button className="pay" disabled={!pw || busy}>{busy ? 'Checking…' : 'Log in'}</button>
      </form>
    </div>
  );
}

function Bookings({ data, reload, flash }) {
  const [show, setShow] = useState('upcoming');
  const now = Date.now();
  const list = data.bookings.filter((b) => show === 'cancelled' ? b.status === 'cancelled' : b.status !== 'cancelled' && (b.status === 'confirmed' || new Date(b.ends_at) > now));
  const groups = {};
  for (const b of list) (groups[dayKey(b.starts_at)] ||= []).push(b);
  const cancel = async (b) => {
    const refund = b.paid_online && !b.refunded && window.confirm(`Refund the ${gbp(b.deposit_pence)} deposit to ${b.name}?\nPress Cancel to keep the deposit.`);
    if (!window.confirm(`Cancel ${b.name}'s ${b.service_name} on ${dayKey(b.starts_at)} at ${hm(b.starts_at)}? They will get an email.`)) return;
    try { const r = await api('/api/admin/bookings', { method: 'POST', body: JSON.stringify({ id: b.id, refund }) }); flash(r.refunded ? 'Booking cancelled and deposit refunded.' : 'Booking cancelled.'); reload(); }
    catch (e) { flash(e.message); }
  };
  const confirmed = data.bookings.filter((b) => b.status === 'confirmed' && new Date(b.starts_at) > now);
  return (
    <section className="panel">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>{confirmed.length} upcoming {confirmed.length === 1 ? 'booking' : 'bookings'}</h2>
        <div className="tabs" style={{ margin: 0 }}>
          <button className="tab admin-filter" aria-selected={show === 'upcoming'} onClick={() => setShow('upcoming')}>Upcoming</button>
          <button className="tab admin-filter" aria-selected={show === 'cancelled'} onClick={() => setShow('cancelled')}>Cancelled</button>
        </div>
      </div>
      <p className="note">This list refreshes by itself every 20 seconds.</p>
      {!list.length && <p className="muted">Nothing here yet.</p>}
      {Object.entries(groups).map(([day, items]) => (
        <div key={day} className="list">
          <p className="dayhead">{day}</p>
          {items.map((b) => (
            <div key={b.id} className="item">
              <div className="who">
                <b>{hm(b.starts_at)} to {hm(b.ends_at)} · {b.service_name}</b>
                <div className="muted">{b.name} · <a href={`tel:${b.phone}`}>{b.phone}</a> · <a href={`mailto:${b.email}`}>{b.email}</a></div>
                {b.notes && <div className="note">Notes: {b.notes}</div>}
              </div>
              <div className="row" style={{ alignItems: 'center' }}>
                <span className={`badge ${b.status}`}>{b.status === 'pending' ? 'Paying now' : b.status}</span>
                <span className="muted">{gbp(b.price_pence)}{b.deposit_pence ? ` · ${gbp(b.deposit_pence)} ${b.refunded ? 'refunded' : 'paid'}` : ''}</span>
                {b.status === 'confirmed' && <button className="btn ghost" onClick={() => cancel(b)}>Cancel</button>}
              </div>
            </div>
          ))}
        </div>
      ))}
    </section>
  );
}

function Blocks({ data, reload, flash }) {
  const [f, setF] = useState({ date: todayISO(), endDate: '', allDay: true, start: '09:00', end: '18:00', reason: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const add = async (e) => {
    e.preventDefault();
    try {
      await api('/api/admin/blocks', { method: 'POST', body: JSON.stringify({ date: f.date, endDate: f.endDate || f.date, start: f.allDay ? '00:00' : f.start, end: f.allDay ? '23:59' : f.end, reason: f.reason }) });
      flash('Time blocked. Clients can no longer book it.'); setF({ ...f, reason: '' }); reload();
    } catch (x) { flash(x.message); }
  };
  const remove = async (id) => { try { await api(`/api/admin/blocks?id=${id}`, { method: 'DELETE' }); flash('Block removed.'); reload(); } catch (x) { flash(x.message); } };
  return (
    <section className="panel">
      <h2>Block time</h2>
      <p className="muted">Holidays, lunch, personal plans. Blocked times disappear from the booking page straight away. Existing bookings are not changed.</p>
      <form className="fields" onSubmit={add}>
        <label className="field">From<input id="blk-date" type="date" min={todayISO()} value={f.date} onChange={set('date')} required /></label>
        <label className="field">Until (optional)<input id="blk-end-date" type="date" min={f.date} value={f.endDate} onChange={set('endDate')} /></label>
        <label className="check full field" style={{ flexDirection: 'row' }}><input type="checkbox" checked={f.allDay} onChange={set('allDay')} />Whole day</label>
        {!f.allDay && <>
          <label className="field">Start time<input id="blk-start" type="time" value={f.start} onChange={set('start')} /></label>
          <label className="field">End time<input id="blk-end" type="time" value={f.end} onChange={set('end')} /></label>
        </>}
        <label className="field full">Reason, only you see this<input id="blk-reason" value={f.reason} onChange={set('reason')} maxLength={120} placeholder="Holiday" /></label>
        <div className="full"><button className="btn sage">Block this time</button></div>
      </form>
      <div className="list">
        {!data.blocks.length && <p className="muted">No blocked times.</p>}
        {data.blocks.map((b) => (
          <div key={b.id} className="item">
            <div className="who"><b>{dayKey(b.starts_at)} {hm(b.starts_at)} to {dayKey(b.ends_at) === dayKey(b.starts_at) ? '' : dayKey(b.ends_at) + ' '}{hm(b.ends_at)}</b>{b.reason && <div className="muted">{b.reason}</div>}</div>
            <button className="btn ghost" onClick={() => remove(b.id)}>Remove</button>
          </div>
        ))}
      </div>
    </section>
  );
}

const blank = { id: '', name: '', category: 'full', mins: 180, price: '', desc: '', incl: '', policy: '', active: true, sort: 99 };

function Services({ flash }) {
  const [list, setList] = useState(null);
  const [edit, setEdit] = useState(null);
  const load = useCallback(async () => { try { setList((await api('/api/admin/services')).services); } catch (e) { flash(e.message); } }, [flash]);
  useEffect(() => { load(); }, [load]);
  const save = async (e) => {
    e.preventDefault();
    try {
      await api('/api/admin/services', { method: 'PUT', body: JSON.stringify({ ...edit, mins: Number(edit.mins), sort: Number(edit.sort) }) });
      flash('Saved. The booking page shows the change now.'); setEdit(null); load();
    } catch (x) { flash(x.message); }
  };
  const toggle = async (s) => {
    try { await api('/api/admin/services', { method: 'PUT', body: JSON.stringify({ ...s, price: s.price / 100, active: !s.active }) }); load(); } catch (x) { flash(x.message); }
  };
  if (!list) return <section className="panel"><p>Loading…</p></section>;
  if (edit) {
    const set = (k) => (e) => setEdit({ ...edit, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
    return (
      <section className="panel">
        <h2>{edit.id ? 'Edit service' : 'New service'}</h2>
        <form className="fields" onSubmit={save}>
          <label className="field full">Name<input id="svc-name" value={edit.name} onChange={set('name')} required /></label>
          <label className="field">Category<select id="svc-cat" value={edit.category} onChange={set('category')} style={{ minHeight: 48, borderRadius: 12, border: '1.5px solid var(--line)', padding: '0 12px', fontSize: 16 }}>
            {Object.entries(CATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label className="field">Price in £<input id="svc-price" type="number" min="0" step="0.01" inputMode="decimal" value={edit.price} onChange={set('price')} required /></label>
          <label className="field">Length in minutes<input id="svc-mins" type="number" min="5" max="600" step="5" value={edit.mins} onChange={set('mins')} required /></label>
          <label className="field">Order in the list<input id="svc-sort" type="number" value={edit.sort} onChange={set('sort')} /></label>
          <label className="field full">Description<textarea id="svc-desc" value={edit.desc} onChange={set('desc')} maxLength={600} /></label>
          <label className="field full">Appointment includes, one per line<textarea id="svc-incl" value={edit.incl} onChange={set('incl')} /></label>
          <label className="field full">Policy note, shown highlighted and must be ticked<textarea id="svc-policy" value={edit.policy} onChange={set('policy')} maxLength={400} /></label>
          <label className="check full field" style={{ flexDirection: 'row' }}><input type="checkbox" checked={edit.active} onChange={set('active')} />Show on the booking page</label>
          <div className="row full"><button className="btn sage">Save</button><button type="button" className="btn ghost" onClick={() => setEdit(null)}>Back</button></div>
        </form>
      </section>
    );
  }
  return (
    <section className="panel">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Services and prices</h2>
        <button className="btn sage" onClick={() => setEdit(blank)}>Add a service</button>
      </div>
      <p className="muted">Prices you set here are what clients see and what Stripe charges. Hidden services stay in past bookings but cannot be booked.</p>
      {Object.entries(CATS).map(([cat, name]) => (
        <div key={cat} className="list">
          <p className="dayhead">{name}</p>
          {list.filter((s) => s.category === cat).map((s) => (
            <div key={s.id} className="item" style={{ opacity: s.active ? 1 : 0.55 }}>
              <div className="who"><b>{s.name}</b><div className="muted">{gbp(s.price)} · {s.mins} minutes{s.active ? '' : ' · hidden'}</div></div>
              <div className="row">
                <button className="btn ghost" onClick={() => setEdit({ ...s, price: (s.price / 100).toFixed(2), incl: s.incl.join('\n') })}>Edit</button>
                <button className="btn ghost" onClick={() => toggle(s)}>{s.active ? 'Hide' : 'Show'}</button>
              </div>
            </div>
          ))}
        </div>
      ))}
    </section>
  );
}

// Shrinks big phone photos before upload so they load fast for clients.
async function shrink(file, max = 1800) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise((res) => c.toBlob(res, 'image/jpeg', 0.85));
}

function Photos({ flash }) {
  const [v, setV] = useState(Date.now());
  const [busy, setBusy] = useState('');
  const [sets, setSets] = useState([]);
  useEffect(() => { api('/api/admin/services').then((r) => setSets(r.services.filter((x) => x.active))).catch((e) => flash(e.message)); }, [flash]);
  const slots = [['hero', 'Main photo', 'The large framed photo at the top of the site.'], ['detail', 'Round photo', 'The small round photo beside it.']];
  const upload = async (slot, file) => {
    if (!file) return;
    setBusy(slot);
    try {
      const blob = await shrink(file, slot.startsWith('set-') ? 900 : 1800);
      const r = await fetch(`/api/admin/photos?slot=${slot}`, { method: 'POST', body: blob, headers: { 'content-type': 'image/jpeg' } });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Upload failed.');
      flash('Photo updated on the site.'); setV(Date.now());
    } catch (e) { flash(e.message); }
    setBusy('');
  };
  const remove = async (slot) => { try { await api(`/api/admin/photos?slot=${slot}`, { method: 'DELETE' }); flash('Photo removed.'); setV(Date.now()); } catch (e) { flash(e.message); } };
  const pick = (slot, label) => (
    <label className="btn sage">
      {busy === slot ? 'Uploading…' : label}
      <input type="file" accept="image/*" hidden onChange={(e) => { upload(slot, e.target.files[0]); e.target.value = ''; }} />
    </label>
  );
  const hideBroken = { onError: (e) => { e.currentTarget.style.visibility = 'hidden'; }, onLoad: (e) => { e.currentTarget.style.visibility = 'visible'; } };
  return (
    <section className="panel">
      <h2>Photos</h2>
      <p className="muted">Choose a photo from your phone or take one. It is resized and goes live straight away.</p>
      <div className="fields">
        {slots.map(([slot, name, hint]) => (
          <div key={slot} className="item" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            <b>{name}</b><span className="note">{hint} If you remove it, the original photo comes back.</span>
            <img src={`/api/photos/${slot}?t=${v}`} alt="" style={{ width: '100%', maxWidth: 360, aspectRatio: slot === 'detail' ? '1' : '4/5', objectFit: 'cover', objectPosition: '50% 40%', borderRadius: slot === 'detail' ? '50%' : 16, background: 'var(--blush)', alignSelf: 'center' }} onError={(e) => { const d = slot === 'hero' ? 'images/hero.webp' : 'images/logo.webp'; if (!e.currentTarget.src.endsWith(d)) e.currentTarget.src = d; }} />
            <div className="row">{pick(slot, 'Choose photo')}<button className="btn ghost" onClick={() => remove(slot)}>Remove</button></div>
          </div>
        ))}
      </div>
      <h2 style={{ marginTop: 28 }}>Set photos</h2>
      <p className="muted">Each set shows a round photo when a client taps it. Use a close up of that lash style. Sets without a photo show a drawing of the style.</p>
      <div className="set-rows">
        {sets.map((x) => {
          const slot = `set-${x.id}`;
          return (
            <div key={x.id} className="set-row">
              <div className="thumb"><LashArt id={x.id} /><img src={`/api/photos/${slot}?t=${v}`} alt="" {...hideBroken} /></div>
              <b>{x.name}</b>
              <div className="row">{pick(slot, 'Photo')}<button className="btn ghost" onClick={() => remove(slot)}>Remove</button></div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Hours({ data, reload, flash }) {
  const [s, setS] = useState(() => JSON.parse(JSON.stringify(data.settings)));
  const setRange = (d, i, k, val) => { const h = { ...s.hours }; h[d] = h[d].map((r, j) => (j === i ? (k ? [r[0], val] : [val, r[1]]) : r)); setS({ ...s, hours: h }); };
  const toggleDay = (d) => { const h = { ...s.hours }; h[d] = h[d]?.length ? [] : [['09:00', '18:00']]; setS({ ...s, hours: h }); };
  const addRange = (d) => { const h = { ...s.hours }; h[d] = [...h[d], ['13:00', '17:00']]; setS({ ...s, hours: h }); };
  const delRange = (d, i) => { const h = { ...s.hours }; h[d] = h[d].filter((_, j) => j !== i); setS({ ...s, hours: h }); };
  const save = async () => {
    try { await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify(s) }); flash('Saved. Free times have updated.'); reload(); }
    catch (e) { flash(e.message); }
  };
  return (
    <section className="panel">
      <h2>Opening hours</h2>
      <p className="muted">Clients can only book whole treatments that fit inside these hours. Split a day, for example around lunch, with a second time range.</p>
      <div className="hours">
        {[1, 2, 3, 4, 5, 6, 7].map((d) => {
          const ranges = s.hours[d] || [];
          return (
            <div key={d} className="h">
              <label className="check"><input type="checkbox" checked={ranges.length > 0} onChange={() => toggleDay(d)} /><b>{DAYS[d]}</b></label>
              <div className="r">
                {!ranges.length && <span className="muted">Closed</span>}
                {ranges.map((r, i) => (
                  <span key={i} className="r">
                    <input type="time" aria-label={`${DAYS[d]} opens`} value={r[0]} onChange={(e) => setRange(d, i, 0, e.target.value)} />
                    <span>to</span>
                    <input type="time" aria-label={`${DAYS[d]} closes`} value={r[1]} onChange={(e) => setRange(d, i, 1, e.target.value)} />
                    {i > 0 && <button className="btn ghost" onClick={() => delRange(d, i)}>Remove</button>}
                  </span>
                ))}
                {ranges.length > 0 && ranges.length < 3 && <button className="btn ghost" onClick={() => addRange(d)}>Add time range</button>}
              </div>
            </div>
          );
        })}
      </div>
      <h2 style={{ marginTop: 10 }}>Booking rules</h2>
      <div className="fields">
        <label className="field">Deposit in £ (0 means pay on the day)<input id="set-deposit" type="number" min="0" step="1" value={s.depositPence / 100} onChange={(e) => setS({ ...s, depositPence: Math.round(Number(e.target.value) * 100) })} /></label>
        <label className="field">Minimum notice in hours<input id="set-notice" type="number" min="0" max="336" value={s.minNoticeHours} onChange={(e) => setS({ ...s, minNoticeHours: Number(e.target.value) })} /></label>
        <label className="field">How many days ahead clients can book<input id="set-ahead" type="number" min="1" max="365" value={s.maxDaysAhead} onChange={(e) => setS({ ...s, maxDaysAhead: Number(e.target.value) })} /></label>
        <label className="field">Start times every (minutes)<input id="set-step" type="number" min="5" max="120" step="5" value={s.slotStepMins} onChange={(e) => setS({ ...s, slotStepMins: Number(e.target.value) })} /></label>
      </div>
      <h2 style={{ marginTop: 10 }}>WhatsApp</h2>
      <div className="fields">
        <label className="field full">WhatsApp number for the chat button on your site<input id="set-wa" type="tel" inputMode="tel" autoComplete="tel" placeholder="07700 900000" value={s.whatsapp || ''} onChange={(e) => setS({ ...s, whatsapp: e.target.value })} /><span className="note">Leave it empty to hide the button.</span></label>
      </div>
      <div><button className="btn sage" onClick={save}>Save hours and settings</button></div>
    </section>
  );
}
