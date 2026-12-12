'use client';

import { useEffect, useState } from 'react';

// Floating WhatsApp button drawn after the Bonita Lashes icon. The lash line blinks every
// few seconds, the sparkle twinkles, and the lashes flutter when the button is touched.

const GLYPH = 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z';

// Lash line in the style of the Bonita Lashes icon: a lid curve over the WhatsApp sign,
// with tapered lashes that grow longer and curl towards the outer corner on the right.
const LID = { p0: [16, 48], c: [44, 11], p2: [79, 36] };
const on = (t) => [0, 1].map((k) => (1 - t) ** 2 * LID.p0[k] + 2 * (1 - t) * t * LID.c[k] + t ** 2 * LID.p2[k]);
const tan = (t) => [0, 1].map((k) => 2 * (1 - t) * (LID.c[k] - LID.p0[k]) + 2 * t * (LID.p2[k] - LID.c[k]));

function taper(P0, P1, P2, w0) {
  const left = [], right = [];
  for (let j = 0; j <= 8; j++) {
    const u = j / 8;
    const x = (1 - u) ** 2 * P0[0] + 2 * (1 - u) * u * P1[0] + u ** 2 * P2[0];
    const y = (1 - u) ** 2 * P0[1] + 2 * (1 - u) * u * P1[1] + u ** 2 * P2[1];
    const dx = 2 * (1 - u) * (P1[0] - P0[0]) + 2 * u * (P2[0] - P1[0]);
    const dy = 2 * (1 - u) * (P1[1] - P0[1]) + 2 * u * (P2[1] - P1[1]);
    const m = Math.hypot(dx, dy) || 1, w = w0 * (1 - u) + 0.08;
    left.push([x - (dy / m) * w, y + (dx / m) * w]);
    right.push([x + (dy / m) * w, y - (dx / m) * w]);
  }
  return 'M' + [...left, ...right.reverse()].map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L') + 'Z';
}

const LASHES = Array.from({ length: 26 }, (_, i) => {
  const t = 0.14 + (0.86 * i) / 25;
  const P0 = on(t), [tx, ty] = tan(t), m = Math.hypot(tx, ty);
  const ux = tx / m, uy = ty / m; // along the lid, left to right
  const nx = uy, ny = -ux; // away from the eye
  const len = 4.5 + 9 * t ** 1.4 + (i % 3 === 0 ? 2.5 : 0); // longer to the right, with a few longer spikes
  const lean = 0.3 + 0.9 * t ** 2; // the outer corner lashes sweep out and down
  const P1 = [P0[0] + nx * len * 0.7, P0[1] + ny * len * 0.7];
  const P2 = [P0[0] + nx * len * 0.75 + ux * len * lean, P0[1] + ny * len * 0.75 + uy * len * lean];
  return taper(P0, P1, P2, 0.75 + 0.45 * t);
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
        <circle className="wa-ring" cx="50" cy="50" r="46" />
        <circle className="wa-disc" cx="50" cy="50" r="48" />
        <circle cx="50" cy="50" r="44.5" fill="none" stroke="#dfe6d8" strokeWidth="1.2" strokeOpacity=".7" />
        <g transform="translate(33.5 44) scale(1.38)"><path d={GLYPH} fill="#fff" /></g>
        <g className="wa-lid">
          <path d={`M${LID.p0.join(' ')}Q${LID.c.join(' ')} ${LID.p2.join(' ')}`} fill="none" stroke="#2b1a1f" strokeWidth="2.4" strokeLinecap="round" />
          {LASHES.map((d, i) => <path key={i} className="wa-lash" d={d} style={{ animationDelay: `${i * 25}ms` }} />)}
        </g>
        <path className="wa-spark" d="M84 13 L85.3 17 L89.3 18.3 L85.3 19.6 L84 23.6 L82.7 19.6 L78.7 18.3 L82.7 17Z" fill="#fff" />
      </svg>
    </a>
  );
}
