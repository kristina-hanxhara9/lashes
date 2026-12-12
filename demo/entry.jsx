import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import { installMock, currentCategories, getSettings } from './mock.js';
import Booking from '../app/booking.js';
import WhatsApp from '../app/whatsapp.js';
import { Wand, Tweezers, LashMark } from '../app/decor.js';
import Admin from '../app/admin/admin.js';

installMock();
const gbp = (p) => '£' + (p / 100).toFixed(p % 100 ? 2 : 0);
const IG = 'https://www.instagram.com/bonitalashes.xo/';

function Banner({ admin }) {
  return (
    <div style={{ background: '#2b1a1f', color: '#fbeef0', fontSize: 14, padding: '10px max(4vw,16px)', display: 'flex', flexWrap: 'wrap', gap: '6px 16px', justifyContent: 'space-between' }}>
      <span>Preview with sample times. Nothing here is saved, booked or charged.</span>
      {admin ? <a href="#" style={{ color: '#e3a7b2' }}>See the client booking page</a> : <a href="#admin" style={{ color: '#e3a7b2' }}>See Bonita's studio page (password demo)</a>}
    </div>
  );
}

function Home() {
  const [cats, setCats] = useState(currentCategories());
  const [v, setV] = useState(0);
  useEffect(() => {
    const f = () => { setCats(currentCategories()); setV((x) => x + 1); };
    window.addEventListener('demo-services', f);
    return () => window.removeEventListener('demo-services', f);
  }, []);
  const from = (id) => { const p = cats.find((c) => c.id === id)?.items.map((i) => i.price); return p?.length ? Math.min(...p) : null; };
  return (
    <>
      <nav className="wrap nav label">
        <div className="side"><a href="#book">Services and prices</a><a href={IG}>Lash archive</a></div>
        <a className="logo" href="#"><LashMark /><span className="bl-name">Bonita Lashes</span></a>
        <div className="end"><a className="book" href="#book">Book</a></div>
      </nav>
      <main className="wrap hero">
        <div className="copy">
          <span className="label" style={{ color: 'var(--plum)' }}>Lash studio · Harrow, London</span>
          <h1>Book your<br />lashes</h1>
          <p className="lead">Full sets from {gbp(from('full'))} and infills from {gbp(from('infill'))}. Choose your treatment, pick a free time and secure it online in a minute.</p>
          <ul className="creds">
            <li>Qualified eyelash technician</li>
            <li>Based in HA1, Harrow, London</li>
            <li>Out of hours appointments available</li>
          </ul>
          <a className="cta" href="#book">Book an appointment
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </a>
        </div>
        <div className="collage">
          <Wand className="hero-wand" />
          <Tweezers className="hero-tweezers" />
          <svg className="wave" viewBox="0 0 400 400" preserveAspectRatio="none"><path d="M300 0 C200 70 350 140 240 210 C130 280 290 340 190 400 L0 400 L0 0Z" fill="#e3a7b2" /></svg>
          <div className="panel" />
          <div className="main"><img src="images/hero.webp" alt="Lash extensions by Bonita Lashes" /></div>
          <div className="dot"><img src="images/logo.webp" alt="Bonita Lashes logo" /></div>
        </div>
      </main>
      <Booking key={v} categories={cats} deposit={getSettings().depositPence} />
      <footer className="wrap foot"><b className="foot-brand"><LashMark /><span className="bl-name">Bonita Lashes</span></b><span>Qualified eyelash technician · HA1, Harrow, London · Out of hours appointments available</span><span className="foot-links"><a href={IG}>@bonitalashes.xo</a>{getSettings().whatsapp ? <a href={`https://wa.me/${getSettings().whatsapp}`}>WhatsApp</a> : null}</span></footer>
      <WhatsApp number={getSettings().whatsapp} />
    </>
  );
}

function App() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const f = () => setHash(location.hash);
    addEventListener('hashchange', f);
    // Links in the real pages point at site paths; keep them inside the preview.
    const click = (e) => {
      const a = e.target.closest('a');
      if (!a) return;
      const h = a.getAttribute('href') || '';
      if (h === '/' || h === '/#book') { e.preventDefault(); location.hash = h === '/' ? '' : 'book'; }
      if (h === '/admin') { e.preventDefault(); location.hash = 'admin'; }
      if (h === '#book') { e.preventDefault(); if (location.hash === '#admin') location.hash = ''; setTimeout(() => document.getElementById('book')?.scrollIntoView({ behavior: 'smooth' }), 50); }
      if (h === '#') { e.preventDefault(); location.hash = ''; scrollTo(0, 0); }
    };
    document.addEventListener('click', click);
    return () => { removeEventListener('hashchange', f); document.removeEventListener('click', click); };
  }, []);
  const admin = hash === '#admin';
  return <><Banner admin={admin} />{admin ? <Admin /> : <Home />}</>;
}

createRoot(document.getElementById('root')).render(<App />);
