// Lash tools used as details around the site: a small drawn lash fan, and Bonita's own
// pictures of her tweezers and mascara wand.

const fanPaths = (bx, by, n = 9, len = 62, from = -152, to = -98, curl = 14) =>
  Array.from({ length: n }, (_, k) => {
    const th = ((from + ((to - from) * k) / (n - 1)) * Math.PI) / 180;
    const L = len - Math.abs(k - (n - 1) / 2) * 2.2;
    const ex = bx + L * Math.cos(th), ey = by + L * Math.sin(th);
    // bend each lash so the fan curls, like a real handmade volume fan
    const cx = bx + L * 0.55 * Math.cos(th) + curl * Math.sin(th), cy = by + L * 0.55 * Math.sin(th) - curl * Math.cos(th) * 0.4;
    return `M${bx} ${by}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
  });

export function LashFan({ className = '', style }) {
  return (
    <svg className={`fan ${className}`} style={style} viewBox="-30 30 90 80" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeLinecap="round">
        {fanPaths(40, 104).map((d, i) => <path key={i} d={d} strokeWidth={1.3} />)}
      </g>
      <path d="M33 103 Q40 99 47 104 Q40 108 33 103Z" fill="currentColor" />
    </svg>
  );
}

// Bonita's own illustrations of her tools. They stay still on purpose.
// The preview build serves pictures from a relative folder, the real site from /images/.
const IMG = process.env.NEXT_PUBLIC_ASSET_BASE || '/images/';
export function Tweezers({ className = '', style }) {
  return <img className={`tool tweezers ${className}`} style={style} src={`${IMG}tweezers.webp`} alt="" aria-hidden="true" width="591" height="700" />;
}

export function Wand({ className = '', style }) {
  return <img className={`tool wand ${className}`} style={style} src={`${IMG}wand.webp`} alt="" aria-hidden="true" width="346" height="700" />;
}

export function Loading({ children }) {
  return <p className="note loading" role="status">{children}</p>;
}

// Lash mark that sits over the name like an upper eyelid, as wide as the name itself,
// so the name reads as the eye. When it blinks the lid closes down over the name.
function taper(P0, P1, P2, w0) {
  const left = [], right = [];
  for (let j = 0; j <= 8; j++) {
    const u = j / 8;
    const x = (1 - u) ** 2 * P0[0] + 2 * (1 - u) * u * P1[0] + u ** 2 * P2[0];
    const y = (1 - u) ** 2 * P0[1] + 2 * (1 - u) * u * P1[1] + u ** 2 * P2[1];
    const dx = 2 * (1 - u) * (P1[0] - P0[0]) + 2 * u * (P2[0] - P1[0]);
    const dy = 2 * (1 - u) * (P1[1] - P0[1]) + 2 * u * (P2[1] - P1[1]);
    const m = Math.hypot(dx, dy) || 1, w = w0 * (1 - u) + 0.1;
    left.push([x - (dy / m) * w, y + (dx / m) * w]);
    right.push([x + (dy / m) * w, y - (dx / m) * w]);
  }
  return 'M' + [...left, ...right.reverse()].map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L') + 'Z';
}

const MARK_LID = { p0: [3, 40], c: [58, 4], p2: [117, 31] };
const markOn = (t) => [0, 1].map((k) => (1 - t) ** 2 * MARK_LID.p0[k] + 2 * (1 - t) * t * MARK_LID.c[k] + t ** 2 * MARK_LID.p2[k]);
const markTan = (t) => [0, 1].map((k) => 2 * (1 - t) * (MARK_LID.c[k] - MARK_LID.p0[k]) + 2 * t * (MARK_LID.p2[k] - MARK_LID.c[k]));
const MARK_LASHES = Array.from({ length: 30 }, (_, i) => {
  const t = 0.08 + (0.92 * i) / 29;
  const P0 = markOn(t), [tx, ty] = markTan(t), m = Math.hypot(tx, ty);
  const ux = tx / m, uy = ty / m, nx = uy, ny = -ux;
  const len = 5 + 11 * t ** 1.3 + (i % 3 === 0 ? 3 : 0);
  const lean = 0.25 + 0.6 * t ** 2;
  const P1 = [P0[0] + nx * len * 0.7, P0[1] + ny * len * 0.7];
  const P2 = [P0[0] + nx * len * 0.75 + ux * len * lean, P0[1] + ny * len * 0.75 + uy * len * lean];
  return taper(P0, P1, P2, 0.9 + 0.5 * t);
});

export function LashMark({ className = '' }) {
  return (
    <svg className={`lash-mark ${className}`} viewBox="0 -4 122 48" aria-hidden="true">
      <g className="lm-lid">
        <path d={`M${MARK_LID.p0.join(' ')}Q${MARK_LID.c.join(' ')} ${MARK_LID.p2.join(' ')}`} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        {MARK_LASHES.map((d, i) => <path key={i} d={d} fill="currentColor" />)}
      </g>
    </svg>
  );
}
