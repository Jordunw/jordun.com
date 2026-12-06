import type { SVGProps } from "react";

const INK = "#1b1b1b";

/** Points of a starburst around (cx, cy). */
function starburst(cx: number, cy: number, outer: number, inner: number, points: number) {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? inner : outer;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(" ");
}

/** A yellow starburst sticker: "NEW!" over a two-line caption. Drawn inside a parent SVG. */
export function Starburst({ cx, cy, lines }: { cx: number; cy: number; lines: [string, string] }) {
  return (
    <g>
      <polygon points={starburst(cx, cy + 3, 62, 52, 18)} fill="rgba(0,30,70,0.3)" />
      <polygon points={starburst(cx, cy, 62, 52, 18)} fill="#ffcc1a" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <circle cx={cx} cy={cy} r="43" fill="#ff8a1a" stroke={INK} strokeWidth="3" />
      <circle cx={cx} cy={cy} r="37" fill="none" stroke="#ffd36a" strokeWidth="2" strokeDasharray="4 4" />
      <text x={cx} y={cy - 6} textAnchor="middle" fontSize="22" className="pg-comic" fill="#fff" stroke={INK} strokeWidth="4" paintOrder="stroke">
        NEW!
      </text>
      <text x={cx} y={cy + 12} textAnchor="middle" fontSize="12.5" className="pg-display" fill="#fff" stroke="#7a3a00" strokeWidth="3" paintOrder="stroke">
        {lines[0]}
      </text>
      <text x={cx} y={cy + 26} textAnchor="middle" fontSize="12.5" className="pg-display" fill="#fff" stroke="#7a3a00" strokeWidth="3" paintOrder="stroke">
        {lines[1]}
      </text>
    </g>
  );
}

/** Footer badge: a little CRT monitor reading "1024×768". */
export const MonitorBadge = (p: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 64 64" role="img" aria-label="Best viewed at 1024×768" {...p}>
    <rect x="4" y="6" width="56" height="40" rx="6" fill="#e9eef2" stroke={INK} strokeWidth="3" />
    <rect x="10" y="12" width="44" height="28" rx="3" fill="#0186b1" stroke={INK} strokeWidth="2" />
    <text x="32" y="25" textAnchor="middle" fontSize="8.5" fill="#fff" fontWeight="bold" fontFamily="Verdana, sans-serif">1024</text>
    <text x="32" y="35" textAnchor="middle" fontSize="8.5" fill="#fff" fontWeight="bold" fontFamily="Verdana, sans-serif">×768</text>
    <path d="M24 46 L 22 56 H 42 L 40 46" fill="#c9d3dc" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
  </svg>
);
