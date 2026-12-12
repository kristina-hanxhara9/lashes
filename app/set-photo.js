// Round reference picture for a lash set. Shows Bonita's own photo when she has
// uploaded one for that set, otherwise a drawn lash line in the style of the set.

const STYLES = {
  classic: { n: 26, len: (t) => 13 + 7 * Math.sin(Math.PI * t), w: 1.3 },
  hybrid: { n: 34, len: (t) => 14 + 8 * Math.sin(Math.PI * t) + 4 * t, w: 1.2 },
  'light-volume': { n: 44, len: (t) => 15 + 8 * Math.sin(Math.PI * t) + 4 * t, w: 1.1 },
  russian: { n: 66, len: (t) => 16 + 8 * Math.sin(Math.PI * t) + 5 * t, w: 1.15 },
  angel: { n: 30, len: (t) => 12 + 6 * Math.sin(Math.PI * t), w: 0.8, o: 0.85 },
  wispy: { n: 44, len: (t, i) => 12 + 5 * Math.sin(Math.PI * t) + (i % 5 === 0 ? 11 : 0), w: 1 },
  anime: { n: 40, len: (t, i) => (i % 5 === 0 ? 24 : 8 + 2 * Math.sin(Math.PI * t)), w: (i) => (i % 5 === 0 ? 2.2 : 0.9) },
  removal: { n: 16, len: (t) => 10 + 5 * Math.sin(Math.PI * t), w: 0.9, o: 0.35 },
};

export function styleFor(id = '') {
  if (id.includes('anime')) return 'anime';
  if (id.includes('wispy')) return 'wispy';
  if (id.includes('angel')) return 'angel';
  if (id.includes('russian')) return 'russian';
  if (id.includes('light-volume')) return 'light-volume';
  if (id.includes('hybrid')) return 'hybrid';
  if (id.includes('removal')) return 'removal';
  return 'classic';
}

export function LashArt({ id }) {
  const st = STYLES[styleFor(id)];
  // Closed eye lid: a quadratic curve from (22,52) through control (60,80) to (98,52).
  const P0 = [22, 52], P1 = [60, 80], P2 = [98, 52];
  // Each set blinks at its own moment, so the list never blinks all at once.
  const delay = -([...id].reduce((n, c) => n + c.charCodeAt(0), 0) % 50) / 10;
  const lines = [];
  for (let i = 0; i < st.n; i++) {
    const t = 0.04 + (0.92 * i) / (st.n - 1);
    const x = (1 - t) ** 2 * P0[0] + 2 * (1 - t) * t * P1[0] + t ** 2 * P2[0];
    const y = (1 - t) ** 2 * P0[1] + 2 * (1 - t) * t * P1[1] + t ** 2 * P2[1];
    const dx = 2 * (1 - t) * (P1[0] - P0[0]) + 2 * t * (P2[0] - P1[0]);
    const dy = 2 * (1 - t) * (P1[1] - P0[1]) + 2 * t * (P2[1] - P1[1]);
    const m = Math.hypot(dx, dy);
    const nx = -dy / m, ny = dx / m; // points down and out from the lid
    const L = st.len(t, i);
    const ex = x + nx * L + (t - 0.5) * 10, ey = y + ny * L;
    const cx = x + nx * L * 0.55, cy = y + ny * L * 0.55 + 2;
    const w = typeof st.w === 'function' ? st.w(i) : st.w;
    lines.push(<path key={i} className="la-lash" style={{ animationDelay: `${(i % 12) * 25}ms` }} d={`M${x.toFixed(1)} ${y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`} strokeWidth={w} />);
  }
  return (
    <svg viewBox="0 0 120 120" role="img" aria-label="Illustration of this lash style">
      <rect width="120" height="120" fill="#f3e2e5" />
      <g className="la-eye" style={{ animationDelay: `${delay}s` }}>
        <g fill="none" stroke="#2b1a1f" strokeLinecap="round" opacity={st.o || 1}>{lines}</g>
        <path d="M22 52 Q60 80 98 52" fill="none" stroke="#2b1a1f" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export default function SetPhoto({ svc }) {
  return (
    <div className="set-photo">
      {svc.photo ? <img src={svc.photo} alt={`${svc.name} by Bonita Lashes`} /> : <LashArt id={svc.id} />}
    </div>
  );
}
