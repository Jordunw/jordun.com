import type { SVGProps } from "react";

const INK = "#1b1b1b";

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
