export const INSTAGRAM = 'https://www.instagram.com/bonitalashes.xo/';

export function Nav() {
  return (
    <nav className="wrap nav label">
      <div className="side">
        <a href="/#book">Services and prices</a>
        <a href={INSTAGRAM}>Lash archive</a>
      </div>
      <a className="logo" href="/"><b>BL</b><span>Bonita Lashes</span></a>
      <div className="end"><a className="book" href="/#book">Book</a></div>
    </nav>
  );
}

export function Footer() {
  return (
    <footer className="wrap foot">
      <b>Bonita Lashes</b>
      <span>Qualified eyelash technician · HA1, Harrow, London · Out of hours appointments available</span>
      <a href={INSTAGRAM}>@bonitalashes.xo</a>
    </footer>
  );
}
