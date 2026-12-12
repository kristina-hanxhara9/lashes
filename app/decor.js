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
