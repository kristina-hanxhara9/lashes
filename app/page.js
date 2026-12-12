import { getCategories } from '@/lib/services';
import { getSettings } from '@/lib/settings';
import { photoVersions } from '@/lib/photos';
import { formatGBP } from '@/lib/services';
import { Nav, Footer } from './site';
import Booking from './booking';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [settings, categories, photos] = await Promise.all([getSettings(), getCategories(), photoVersions()]);
  const hero = photos.hero ? `/api/photos/hero?v=${photos.hero}` : null;
  const detail = photos.detail ? `/api/photos/detail?v=${photos.detail}` : null;
  const from = (cat) => { const p = categories.find((c) => c.id === cat)?.items.map((i) => i.price); return p?.length ? Math.min(...p) : null; };
  const fullFrom = from('full'), infillFrom = from('infill');
  return (
    <>
      <Nav />
      <main className="wrap hero">
        <div className="copy">
          <span className="label" style={{ color: 'var(--plum)' }}>Lash studio · Harrow, London</span>
          <h1>Book your<br />lashes</h1>
          <p className="lead">{fullFrom != null && infillFrom != null ? `Full sets from ${formatGBP(fullFrom)} and infills from ${formatGBP(infillFrom)}. ` : ''}Choose your treatment, pick a free time and secure it online in a minute.</p>
          <ul className="creds">
            <li>Qualified eyelash technician</li>
            <li>Based in HA1, Harrow, London</li>
            <li>Out of hours appointments available</li>
          </ul>
          <a className="cta" href="#book">Book an appointment
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </a>
        </div>
        <div className="collage" aria-hidden={!hero}>
          <svg className="wave" viewBox="0 0 400 400" preserveAspectRatio="none" aria-hidden="true"><path d="M300 0 C200 70 350 140 240 210 C130 280 290 340 190 400 L0 400 L0 0Z" fill="#e3a7b2" /></svg>
          <div className="panel" />
          <div className="main">{hero ? <img src={hero} alt="Lash extensions by Bonita Lashes" /> : <div className="ph">Lash photo</div>}</div>
          <div className="dot">{detail ? <img src={detail} alt="Close up of a lash set" /> : <div className="ph">Lash detail</div>}</div>
        </div>
      </main>
      {categories.length ? <Booking categories={categories} deposit={settings.depositPence} /> : null}
      <Footer />
    </>
  );
}
