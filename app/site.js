import { LashMark } from './decor';
export const INSTAGRAM = 'https://www.instagram.com/bonitalashes.xo/';

export function Nav() {
  return (
    <nav className="wrap nav label">
      <div className="side">
        <a href="/#book">Services and prices</a>
        <a href={INSTAGRAM}>Lash archive</a>
      </div>
      <a className="logo" href="/"><LashMark /><span className="bl-name">Bonita Lashes</span></a>
      <div className="end"><a className="book" href="/#book">Book</a></div>
    </nav>
  );
}

export function Footer({ whatsapp }) {
  return (
    <footer className="wrap foot">
      <b className="foot-brand"><LashMark /><span className="bl-name">Bonita Lashes</span></b>
      <span>Qualified eyelash technician · HA1, Harrow, London · Out of hours appointments available</span>
      <span className="foot-links">
        <a href={INSTAGRAM}>@bonitalashes.xo</a>
        {whatsapp ? <a href={`https://wa.me/${whatsapp}`}>WhatsApp</a> : null}
      </span>
    </footer>
  );
}
