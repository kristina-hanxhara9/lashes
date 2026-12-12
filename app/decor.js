// Drawn lash tools used as moving details around the site, in the taupe of the logo:
// tweezers holding a lash fan, and a mascara spoolie. Plain SVG so they stay sharp and light.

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

export function Tweezers({ className = '', style }) {
  return (
    <svg className={`tweezers ${className}`} style={style} viewBox="-30 20 250 112" aria-hidden="true">
      <defs>
        <linearGradient id="tw-metal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9cfc4" />
          <stop offset=".45" stopColor="#f3ede6" />
          <stop offset="1" stopColor="#9d9187" />
        </linearGradient>
      </defs>
      <g className="tw-fan" fill="none" stroke="#8f8479" strokeLinecap="round">
        {fanPaths(40, 104).map((d, i) => <path key={i} d={d} strokeWidth={1.3} />)}
        <path d="M33 103 Q40 99 47 104 Q40 108 33 103Z" fill="#8f8479" stroke="none" />
      </g>
      <g className="tw-tool">
        <path d="M220 24 L220 38 L92 92 Q70 101 44 104 L42 100 Q66 95 86 84Z" fill="url(#tw-metal)" stroke="#8f8479" strokeWidth="1" />
        <path d="M220 40 L220 54 L98 100 Q76 108 46 108 L45 104 Q70 103 92 94Z" fill="url(#tw-metal)" stroke="#8f8479" strokeWidth="1" />
        <path d="M214 30 L96 86" stroke="#fff" strokeOpacity=".7" strokeWidth="1.4" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function Spoolie({ className = '', style }) {
  const bristles = [];
  for (let y = 12; y <= 88; y += 3.2) {
    const k = Math.sin((Math.PI * (y - 8)) / 84);
    const w = 5 + 10 * Math.sqrt(Math.max(k, 0));
    bristles.push(<path key={y} d={`M${30 - w} ${y - 2.5}L${30 + w} ${y + 2.5}M${30 - w} ${y + 2.5}L${30 + w} ${y - 2.5}`} />);
  }
  return (
    <svg className={`spoolie ${className}`} style={style} viewBox="0 0 60 220" aria-hidden="true">
      <rect x="27" y="86" width="6" height="130" rx="3" fill="#6f6763" />
      <g className="sp-brush" stroke="#6f6763" strokeWidth="1.15" strokeLinecap="round" fill="none">{bristles}</g>
      <path d="M30 8 L30 92" stroke="#6f6763" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="30" cy="8" r="3" fill="#6f6763" />
    </svg>
  );
}

// Small loading sign: a spoolie that twirls while times load.
export function Loading({ children }) {
  return (
    <p className="note loading" role="status">
      <Spoolie className="spin" />
      <span>{children}</span>
    </p>
  );
}
