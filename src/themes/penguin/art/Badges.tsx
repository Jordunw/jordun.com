import type { SVGProps } from "react";

const INK = "#1b1b1b";

/** Footer badge: a little CRT monitor, its screen reading "1024×768" unless given other lines. */
export const MonitorBadge = ({
  lines = ["1024", "×768"],
  ...p
}: SVGProps<SVGSVGElement> & { lines?: [string, string] }) => (
  <svg viewBox="0 0 64 64" {...p}>
    <rect
      x="4"
      y="6"
      width="56"
      height="40"
      rx="6"
      fill="#e9eef2"
      stroke={INK}
      strokeWidth="3"
    />
    <rect
      x="10"
      y="12"
      width="44"
      height="28"
      rx="3"
      fill="#0186b1"
      stroke={INK}
      strokeWidth="2"
    />
    <text
      x="32"
      y="25"
      textAnchor="middle"
      fontSize="8.5"
      fill="#fff"
      fontWeight="bold"
      fontFamily="Verdana, sans-serif"
    >
      {lines[0]}
    </text>
    <text
      x="32"
      y="35"
      textAnchor="middle"
      fontSize="8.5"
      fill="#fff"
      fontWeight="bold"
      fontFamily="Verdana, sans-serif"
    >
      {lines[1]}
    </text>
    <path
      d="M24 46 L 22 56 H 42 L 40 46"
      fill="#c9d3dc"
      stroke={INK}
      strokeWidth="3"
      strokeLinejoin="round"
    />
  </svg>
);
