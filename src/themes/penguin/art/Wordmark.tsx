"use client";

import { useId } from "react";

// The name, lettered like the 2011 Club Penguin logo: Bumbastika capitals, a black inline and a thick blue
// outline, white over yellow, on a soft cyan glow.
//
// The letters are solid colors, shaded toward the bottom by a second, darker copy faded in with a mask. A gradient
// fill on the text itself would be simpler, but Safari (iOS and macOS) paints a gradient on text only inside the
// text's unstretched box, and textLength stretches these lines: the outer letters lost their fill.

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
  // fade: where the shading starts and where it is full, in viewBox units (the line's text box, 45% / 35% down
  // to its bottom)
  const lines = [
    {
      text: first.toUpperCase(),
      y: 50,
      size: 44,
      width: 168,
      color: "#ffffff",
      shade: "#c9d1d9",
      fade: [33.1, 72.4],
    },
    {
      text: last.toUpperCase(),
      y: 88,
      size: 31,
      width: 176,
      color: "#f8c446",
      shade: "#f39316",
      fade: [71.2, 104.3],
    },
  ];
  const text = (
    l: (typeof lines)[number],
    paint: { fill: string; stroke?: string; strokeWidth?: number },
    mask?: string,
  ) => (
    <text
      key={l.text}
      x="100"
      y={l.y}
      fontSize={l.size}
      letterSpacing="-0.05em"
      textAnchor="middle"
      textLength={l.width}
      lengthAdjust="spacingAndGlyphs"
      fill={paint.fill}
      stroke={paint.stroke ?? "none"}
      strokeWidth={paint.strokeWidth}
      strokeLinejoin="round"
      mask={mask}
    >
      {l.text}
    </text>
  );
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
        {lines.map((l, i) => (
          <linearGradient
            key={i}
            id={`${id}-fade${i}`}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1={l.fade[0]}
            x2="0"
            y2={l.fade[1]}
          >
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#fff" stopOpacity="1" />
          </linearGradient>
        ))}
        {lines.map((_, i) => (
          <mask
            key={i}
            id={`${id}-shade${i}`}
            maskUnits="userSpaceOnUse"
            x="-20"
            y="-20"
            width="240"
            height="144"
            style={{ maskType: "alpha" }}
          >
            <rect
              x="-20"
              y="-20"
              width="240"
              height="144"
              fill={`url(#${id}-fade${i})`}
            />
          </mask>
        ))}
      </defs>
      {glow && (
        <ellipse cx="100" cy="56" rx="112" ry="62" fill={`url(#${id}-glow)`} />
      )}
      <g className="pg-logo" style={{ fontFamily: "var(--font-bumbastika)" }}>
        {lines.map((l) =>
          text(l, { fill: "#1d3f9a", stroke: "#1d3f9a", strokeWidth: 12 }),
        )}
        {lines.map((l) =>
          text(l, { fill: "#050510", stroke: "#050510", strokeWidth: 4.5 }),
        )}
        {lines.map((l) => text(l, { fill: l.color }))}
        {lines.map((l, i) =>
          text(l, { fill: l.shade }, `url(#${id}-shade${i})`),
        )}
      </g>
    </svg>
  );
}
