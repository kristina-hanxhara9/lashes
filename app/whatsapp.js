'use client';

import { useEffect, useState } from 'react';

// Floating WhatsApp button. A fan of lashes sits along the top of the circle like an
// eyelid: they blink every few seconds and flutter when the button is touched or hovered.

const GLYPH = 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z';

// Lashes sit on the top arc of the green circle (radius 31, centre 50,50). Each one is a
// tapered shape that grows out of the lid and curls towards the outer corner on the right,
// getting longer towards that corner like a cat eye set.
const LASHES = Array.from({ length: 11 }, (_, i) => {
  const t = i / 10;
  const a = Math.PI * (1.17 + 0.68 * t);
  const len = 9 + 5 * Math.sin(Math.PI * t) + 5 * t;
  const rx = Math.cos(a), ry = Math.sin(a); // outward direction
  const tx = -ry, ty = rx; // along the lid towards the right
  const P0 = [50 + 30.5 * rx, 50 + 30.5 * ry];
  const P1 = [P0[0] + rx * len * 0.75, P0[1] + ry * len * 0.75];
  const P2 = [P0[0] + rx * len * 0.85 + tx * len * 0.55, P0[1] + ry * len * 0.85 + ty * len * 0.55];
  const at = (u) => [0, 1].map((k) => (1 - u) ** 2 * P0[k] + 2 * (1 - u) * u * P1[k] + u ** 2 * P2[k]);
  const left = [], right = [];
  const N = 9;
  for (let j = 0; j <= N; j++) {
    const u = j / N;
    const [x, y] = at(u);
    const dx = 2 * (1 - u) * (P1[0] - P0[0]) + 2 * u * (P2[0] - P1[0]);
    const dy = 2 * (1 - u) * (P1[1] - P0[1]) + 2 * u * (P2[1] - P1[1]);
    const m = Math.hypot(dx, dy) || 1;
    const w = 1.35 * (1 - u) + 0.12; // thick at the root, fine at the tip
    left.push([x - (dy / m) * w, y + (dx / m) * w]);
    right.push([x + (dy / m) * w, y - (dx / m) * w]);
  }
  const pts = [...left, ...right.reverse()];
  return 'M' + pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L') + 'Z';
});

export default function WhatsApp({ number, message = 'Hi Bonita, I would like to ask about a lash appointment.' }) {
  // On a phone the button waits until the big Book button has scrolled away, so it never covers it.
  const [away, setAway] = useState(true);
  const [hello, setHello] = useState(false);
  useEffect(() => {
    const cta = document.querySelector('.hero .cta');
    const phone = window.matchMedia('(max-width: 640px)');
    if (!cta || !('IntersectionObserver' in window)) { setHello(true); return; }
    const io = new IntersectionObserver(([e]) => {
      const hide = phone.matches && e.isIntersecting;
      setAway(hide);
      if (!hide) setHello(true);
    }, { threshold: 0 });
    io.observe(cta);
    return () => io.disconnect();
  }, []);
  if (!number) return null;
  const href = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  return (
    <a className={`wa${away ? ' away' : ''}${hello ? ' hello' : ''}`} href={href} target="_blank" rel="noreferrer" aria-label="Message Bonita on WhatsApp" tabIndex={away ? -1 : 0} aria-hidden={away || undefined}>
      <span className="wa-tip">Chat on WhatsApp</span>
      <svg className="wa-svg" viewBox="0 0 100 100" aria-hidden="true">
        <circle className="wa-ring" cx="50" cy="50" r="31" />
        <circle className="wa-btn" cx="50" cy="50" r="31" />
        <g className="wa-lashes">
          {LASHES.map((d, i) => <path key={i} className="halo" d={d} />)}
          {LASHES.map((d, i) => <path key={`l${i}`} className="lash" d={d} style={{ animationDelay: `${i * 40}ms` }} />)}
        </g>
        <g transform="translate(36 36) scale(1.17)"><path d={GLYPH} fill="#fff" /></g>
      </svg>
    </a>
  );
}
