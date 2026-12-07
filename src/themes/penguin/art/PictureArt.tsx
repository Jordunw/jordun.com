import { useId, type SVGProps } from "react";

/**
 * Tile art from a picture of your own (a .webp, .png, .jpg or .svg under public/), the same shape as the drawn
 * tile art in Icons.tsx: the picture fitted into the middle of a colored tile, whatever its shape, with a soft
 * shadow under it. Icons and logos with transparent backgrounds look best.
 */
export default function PictureArt({
  src,
  color,
  glow,
  ...p
}: SVGProps<SVGSVGElement> & {
  src: string;
  /** The tile. */
  color: string;
  /** The lighter circle in its corner. */
  glow: string;
}) {
  const id = "pic" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg viewBox="0 0 160 100" aria-hidden="true" {...p}>
      <defs>
        <filter id={id} x="-10%" y="-10%" width="120%" height="130%">
          <feDropShadow
            dx="0"
            dy="2.5"
            stdDeviation="1.5"
            floodColor="#1b1b1b"
            floodOpacity="0.4"
          />
        </filter>
      </defs>
      <rect width="160" height="100" fill={color} />
      <circle cx="130" cy="20" r="34" fill={glow} />
      <image
        href={src}
        x="30"
        y="10"
        width="100"
        height="80"
        preserveAspectRatio="xMidYMid meet"
        filter={`url(#${id})`}
      />
    </svg>
  );
}
