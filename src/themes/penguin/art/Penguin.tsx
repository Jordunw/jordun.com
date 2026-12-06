import type { SVGProps } from "react";

// The theme's one penguin character, drawn for this site: egg-shaped, eyes straight on the colored head,
// flat colors with a thick outline. Every penguin on the site is this component with different props.

export type Accessory =
  | "scarf"
  | "tie"
  | "hardhat"
  | "beret"
  | "headset"
  | "mailbag"
  | "laptop"
  | "paper"
  | "wrench"
  | "brush";

const INK = "#1b1b1b";
const FEET = "#f7a823";

interface Props extends Omit<SVGProps<SVGSVGElement>, "color"> {
  color?: string;
  accessories?: Accessory[];
  /** raise the right flipper (needed to hold paper, wrench or brush) */
  wave?: boolean;
  /** face left instead of right */
  flip?: boolean;
  /** color of the scarf, beret or tie */
  accent?: string;
}

export default function Penguin({
  color = "#2a7fd4",
  accessories = [],
  wave = false,
  flip = false,
  accent = "#e23b3b",
  ...svg
}: Props) {
  const has = (a: Accessory) => accessories.includes(a);
  const line = { stroke: INK, strokeWidth: 3.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  return (
    <svg viewBox="-14 -14 152 180" aria-hidden="true" {...svg}>
      <g transform={flip ? "translate(124 0) scale(-1 1)" : undefined}>
        {/* feet */}
        <ellipse cx="44" cy="151" rx="17" ry="7" fill={FEET} {...line} />
        <ellipse cx="76" cy="151" rx="17" ry="7" fill={FEET} {...line} />
        {/* flippers behind the body */}
        <path d="M22 78 C 6 92 3 114 11 128 C 20 121 26 106 29 94 Z" fill={color} {...line} />
        {!wave && <path d="M98 78 C 114 92 117 114 109 128 C 100 121 94 106 91 94 Z" fill={color} {...line} />}
        {/* body, belly, sheen */}
        <path d="M60 12 C 93 12 105 52 104 92 C 103 128 87 150 60 150 C 33 150 17 128 16 92 C 15 52 27 12 60 12 Z" fill={color} {...line} />
        <path d="M60 66 C 82 66 91 92 90 113 C 89 134 77 145 60 145 C 43 145 31 134 30 113 C 29 92 38 66 60 66 Z" fill="#fff" />
        <path d="M34 120 C 40 138 52 144 60 144 C 70 144 82 138 87 124 C 78 134 68 138 60 138 C 50 138 40 132 34 120 Z" fill="#dcebf5" />
        <path d="M37 26 C 43 19 52 16 60 16" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="5" strokeLinecap="round" />
        {/* face */}
        <ellipse cx="47" cy="46" rx="10" ry="12" fill="#fff" {...line} strokeWidth={2.5} />
        <ellipse cx="73" cy="46" rx="10" ry="12" fill="#fff" {...line} strokeWidth={2.5} />
        <ellipse cx="49.5" cy="48.5" rx="5" ry="6.5" fill={INK} />
        <ellipse cx="70.5" cy="48.5" rx="5" ry="6.5" fill={INK} />
        <circle cx="51.5" cy="45.5" r="2" fill="#fff" />
        <circle cx="72.5" cy="45.5" r="2" fill="#fff" />
        <ellipse cx="35" cy="63" rx="6" ry="3.5" fill="#ff8fa3" opacity="0.55" />
        <ellipse cx="85" cy="63" rx="6" ry="3.5" fill="#ff8fa3" opacity="0.55" />
        <path d="M49 61 C 55 55 65 55 71 61 C 65 69 55 69 49 61 Z" fill={FEET} {...line} strokeWidth={2.5} />

        {/* things worn on the body */}
        {has("tie") && (
          <g {...line} strokeWidth={2.5}>
            <path d="M46 66 L 57 73 L 53 63 Z" fill="#fff" />
            <path d="M74 66 L 63 73 L 67 63 Z" fill="#fff" />
            <path d="M57 77 L 53 104 L 60 113 L 67 104 L 63 77 Z" fill={accent} />
            <path d="M55 69 H 65 L 63 77 H 57 Z" fill={accent} />
          </g>
        )}
        {has("scarf") && (
          <g {...line} strokeWidth={3}>
            <path d="M78 84 L 91 114 L 77 117 L 68 90 Z" fill={accent} />
            <path d="M21 72 C 40 84 80 84 99 72 L 100 83 C 80 96 40 96 20 83 Z" fill={accent} />
            <path d="M42 80 L 40 92 M60 83 L 60 95 M78 80 L 80 92" stroke="#fff" strokeWidth={3.5} fill="none" />
          </g>
        )}
        {has("mailbag") && (
          <g {...line}>
            <path d="M30 70 L 94 128" stroke="#6b3f1c" strokeWidth={7} fill="none" />
            <g transform="rotate(-8 96 124)">
              <rect x="90" y="96" width="20" height="14" fill="#fff" />
              <path d="M90 96 L 100 104 L 110 96" fill="none" strokeWidth={2} />
              <rect x="78" y="106" width="36" height="30" rx="5" fill="#9a6431" />
              <path d="M78 112 C 78 106 114 106 114 112 L 110 124 H 82 Z" fill="#b8803f" />
            </g>
          </g>
        )}
        {has("laptop") && (
          <g {...line} strokeWidth={3}>
            <rect x="28" y="92" width="64" height="40" rx="5" fill="#c9d3dc" />
            <circle cx="60" cy="112" r="7" fill="#fff" />
            <path d="M60 106 V 118 M54 112 H 66 M56 108 L 64 116 M64 108 L 56 116" stroke="#7fb3dd" strokeWidth={1.6} />
          </g>
        )}

        {/* hats and headgear */}
        {has("hardhat") && (
          <g {...line} strokeWidth={3}>
            <path d="M32 30 C 30 0 90 0 88 30 Z" fill="#ffcc1a" />
            <path d="M60 4 V 28" stroke="#e0a800" strokeWidth={5} />
            <path d="M22 28 C 40 23 80 23 98 28 L 98 35 C 80 30 40 30 22 35 Z" fill="#ffd84a" />
          </g>
        )}
        {has("beret") && (
          <g {...line} strokeWidth={3}>
            <path d="M26 28 C 22 8 92 0 96 20 C 86 32 40 36 26 28 Z" fill={accent} />
            <circle cx="64" cy="6" r="4.5" fill={accent} />
          </g>
        )}
        {has("headset") && (
          <g {...line}>
            <path d="M18 50 C 16 -2 104 -2 102 50" fill="none" stroke="#3b3b3b" strokeWidth={6} />
            <rect x="10" y="38" width="15" height="24" rx="6" fill="#4a4a4a" />
            <rect x="95" y="38" width="15" height="24" rx="6" fill="#4a4a4a" />
            <path d="M18 60 C 20 74 34 80 44 75" fill="none" stroke="#3b3b3b" strokeWidth={4} />
            <circle cx="46" cy="74" r="4.5" fill="#4a4a4a" />
          </g>
        )}

        {/* the raised flipper, and what it holds */}
        {wave && (
          <>
            {has("paper") && (
              <g transform="rotate(14 118 22)" {...line} strokeWidth={2.5}>
                <rect x="104" y="-2" width="28" height="36" rx="2" fill="#fff" />
                <path d="M109 7 H 127 M109 13 H 127 M109 19 H 127 M109 25 H 121" stroke="#8aa6bd" strokeWidth={2} />
              </g>
            )}
            {has("wrench") && (
              <g transform="rotate(-20 118 24)" {...line} strokeWidth={2.5}>
                <rect x="113" y="6" width="9" height="36" rx="3" fill="#b9c2cc" />
                <path d="M108 -2 C 108 10 127 10 127 -2 L 122 -2 L 122 4 L 113 4 L 113 -2 Z" fill="#b9c2cc" />
              </g>
            )}
            {has("brush") && (
              <g transform="rotate(-25 118 24)" {...line} strokeWidth={2.5}>
                <rect x="114" y="8" width="7" height="34" rx="3" fill="#c98a4b" />
                <path d="M112 8 C 110 -2 116 -8 117.5 -10 C 119 -8 125 -2 123 8 Z" fill="#3b8fe0" />
              </g>
            )}
            <path d="M97 76 C 113 64 123 44 118 32 C 108 37 99 54 91 68 Z" fill={color} {...line} />
          </>
        )}
      </g>
    </svg>
  );
}
