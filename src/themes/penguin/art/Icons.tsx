import type { SVGProps } from "react";

// Small icons and tile art for the theme, all drawn for this site.

type P = SVGProps<SVGSVGElement>;
const INK = "#1b1b1b";

/** White arrow for the orange "Read More" button. */
export const Arrow = (p: P) => (
  <svg viewBox="0 0 20 16" aria-hidden="true" {...p}>
    <path
      d="M2 6 H 11 V 2 L 18 8 L 11 14 V 10 H 2 Z"
      fill="#fff"
      stroke="#8a4f00"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

/** A gear's outline as a path, centered on (cx, cy). */
export function gearPath(cx: number, cy: number, r: number, teeth = 8) {
  const pts: string[] = [];
  const inner = r * 0.78;
  for (let i = 0; i < teeth * 4; i++) {
    const a = (i / (teeth * 4)) * Math.PI * 2;
    const rr = i % 4 < 2 ? r : inner;
    pts.push(
      `${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)}`,
    );
  }
  return `M${pts.join(" L ")} Z`;
}

/** Tile art: a little keyboard of piano keys (the synthesizer). */
export const KeysArt = (p: P) => (
  <svg viewBox="0 0 160 100" aria-hidden="true" {...p}>
    <rect width="160" height="100" fill="#7b4fc9" />
    <circle cx="130" cy="20" r="34" fill="#9467e0" />
    <g stroke={INK} strokeWidth="3" strokeLinejoin="round">
      <rect x="18" y="22" width="124" height="62" rx="8" fill="#2f2f3a" />
      <circle cx="36" cy="36" r="6" fill="#ffcc1a" />
      <circle cx="54" cy="36" r="6" fill="#4fd0ff" />
      <rect x="70" y="31" width="58" height="10" rx="4" fill="#1aff9c" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect
          key={i}
          x={26 + i * 16}
          y="48"
          width="16"
          height="30"
          fill="#fff"
        />
      ))}
      {[0, 1, 3, 4, 5].map((i) => (
        <rect
          key={i}
          x={37 + i * 16}
          y="48"
          width="10"
          height="18"
          fill={INK}
        />
      ))}
    </g>
  </svg>
);

/** Tile art: a browser window showing a tiny penguin site (this website). */
export const BrowserArt = (p: P) => (
  <svg viewBox="0 0 160 100" aria-hidden="true" {...p}>
    <rect width="160" height="100" fill="#2a8ad8" />
    <circle cx="28" cy="84" r="30" fill="#4aa3ea" />
    <g stroke={INK} strokeWidth="3" strokeLinejoin="round">
      <rect x="22" y="14" width="116" height="74" rx="8" fill="#fff" />
      <path d="M22 30 H 138" />
      <path
        d="M22 22 C 22 17 26 14 30 14 H 130 C 134 14 138 17 138 22 V 30 H 22 Z"
        fill="#dfe9f2"
      />
      <circle cx="32" cy="22" r="3" fill="#ff6b5b" strokeWidth="1.5" />
      <circle cx="42" cy="22" r="3" fill="#ffcc1a" strokeWidth="1.5" />
      <rect x="32" y="38" width="44" height="40" rx="6" fill="#0186b1" />
      <path d="M36 70 C 44 60 64 60 72 70 Z" fill="#fff" strokeWidth="2" />
      <rect
        x="84"
        y="40"
        width="44"
        height="7"
        rx="3"
        fill="#ffcc1a"
        strokeWidth="2"
      />
      <rect
        x="84"
        y="54"
        width="44"
        height="5"
        rx="2"
        fill="#c2e4f9"
        strokeWidth="2"
      />
      <rect
        x="84"
        y="64"
        width="34"
        height="5"
        rx="2"
        fill="#c2e4f9"
        strokeWidth="2"
      />
    </g>
  </svg>
);

/** Tile art: a bar chart with a trend line (the meta analyzer). */
export const ChartArt = (p: P) => (
  <svg viewBox="0 0 160 100" aria-hidden="true" {...p}>
    <rect width="160" height="100" fill="#14606e" />
    <circle cx="132" cy="80" r="36" fill="#1b7685" />
    <g stroke={INK} strokeWidth="3" strokeLinejoin="round">
      <rect x="20" y="14" width="120" height="74" rx="8" fill="#e9f7fb" />
      <rect x="34" y="56" width="16" height="24" fill="#3987e5" />
      <rect x="58" y="42" width="16" height="38" fill="#ffcc1a" />
      <rect x="82" y="50" width="16" height="30" fill="#e66767" />
      <rect x="106" y="28" width="16" height="52" fill="#1aaf6c" />
      <path
        d="M30 50 L 58 34 L 84 42 L 120 20"
        fill="none"
        stroke="#023a69"
        strokeWidth="3.5"
      />
    </g>
  </svg>
);

/** Tile art fallback: a big gear. */
export const GearArt = (p: P) => (
  <svg viewBox="0 0 160 100" aria-hidden="true" {...p}>
    <rect width="160" height="100" fill="#f08a24" />
    <path
      d={gearPath(80, 50, 34, 10)}
      fill="#d7dee5"
      stroke={INK}
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <circle
      cx="80"
      cy="50"
      r="12"
      fill="#f08a24"
      stroke={INK}
      strokeWidth="3"
    />
  </svg>
);

/** A round badge icon with a letter, for the experience tab list. */
export const LetterBadge = ({
  letter,
  color,
  ...p
}: P & { letter: string; color: string }) => (
  <svg viewBox="0 0 44 44" aria-hidden="true" {...p}>
    <circle
      cx="22"
      cy="22"
      r="19"
      fill="#fff"
      stroke="#9cc9e8"
      strokeWidth="3"
    />
    <circle
      cx="22"
      cy="22"
      r="14"
      fill={color}
      stroke={INK}
      strokeWidth="2.5"
    />
    <text
      x="22"
      y="28"
      textAnchor="middle"
      fontSize="16"
      fill="#fff"
      className="pg-display"
      stroke={INK}
      strokeWidth="0.8"
    >
      {letter}
    </text>
  </svg>
);

/** A small clock face for the time-zone widget. */
export const ClockIcon = (p: P) => (
  <svg viewBox="0 0 40 40" aria-hidden="true" {...p}>
    <circle cx="20" cy="20" r="16" fill="#fff" stroke={INK} strokeWidth="3" />
    <path
      d="M20 10 V 20 L 27 24"
      fill="none"
      stroke="#e23b3b"
      strokeWidth="3"
      strokeLinecap="round"
    />
  </svg>
);

/** A pin for the "Elsewhere" widget. */
export const PinIcon = (p: P) => (
  <svg viewBox="0 0 40 40" aria-hidden="true" {...p}>
    <path
      d="M20 37 C 20 37 6 22 6 15 A 14 14 0 0 1 34 15 C 34 22 20 37 20 37 Z"
      fill="#e23b3b"
      stroke={INK}
      strokeWidth="3"
    />
    <circle cx="20" cy="15" r="5" fill="#fff" stroke={INK} strokeWidth="2.5" />
  </svg>
);
