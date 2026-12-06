"use client";

import { useId } from "react";

// The name, lettered like the 2011 Club Penguin logo: Bumbastika capitals, a black inline and a thick blue
// outline, white over yellow, on a soft cyan glow.

export default function Wordmark({
  first,
  last,
  glow = true,
}: {
  first: string;
  last: string;
  glow?: boolean;
}) {
  const id = "wm" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const lines = [
    {
      text: first.toUpperCase(),
      y: 50,
      size: 44,
      width: 168,
      fill: `url(#${id}-white)`,
    },
    {
      text: last.toUpperCase(),
      y: 88,
      size: 31,
      width: 176,
      fill: `url(#${id}-yellow)`,
    },
  ];
  const layer = (stroke: string, width: number, fill: string) =>
    lines.map((l) => (
      <text
        key={l.text}
        x="100"
        y={l.y}
        fontSize={l.size}
        letterSpacing="-0.05em"
        textAnchor="middle"
        textLength={l.width}
        lengthAdjust="spacingAndGlyphs"
        fill={fill === "line" ? l.fill : fill}
        stroke={stroke}
        strokeWidth={width}
        strokeLinejoin="round"
      >
        {l.text}
      </text>
    ));
  return (
    <svg
      viewBox="0 0 200 104"
      className="block h-auto w-full overflow-visible"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" stopColor="#00b4e0" stopOpacity="0.95" />
          <stop offset="0.55" stopColor="#00add8" stopOpacity="0.5" />
          <stop offset="1" stopColor="#00add8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-white`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.45" stopColor="#ffffff" />
          <stop offset="1" stopColor="#c9d1d9" />
        </linearGradient>
        <linearGradient id={`${id}-yellow`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.35" stopColor="#f8c446" />
          <stop offset="1" stopColor="#f39316" />
        </linearGradient>
      </defs>
      {glow && (
        <ellipse cx="100" cy="56" rx="112" ry="62" fill={`url(#${id}-glow)`} />
      )}
      <g className="pg-logo" style={{ fontFamily: "var(--font-bumbastika)" }}>
        {layer("#1d3f9a", 12, "#1d3f9a")}
        {layer("#050510", 4.5, "#050510")}
        {layer("none", 0, "line")}
      </g>
    </svg>
  );
}
