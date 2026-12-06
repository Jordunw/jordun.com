// The 2011 site's "PLAY NOW!" button (PlayNowButtonGraphic in assets/swf/homepage/WwwSwfMain-navigation_3.swf),
// its shapes copied out of the movie. On hover the brighter top layer fades away and the label pops, as in
// PlayNowButton.as; the CSS is .pg-playnow in penguin.css.

const PILL =
  "M73.3 -19.25 Q78 -14.5 78 -7.85 L78 7.8 Q78 14.45 73.3 19.2 68.6 23.95 62 24 L-62 24 Q-68.6 23.95 -73.3 19.2 -78 14.45 -78 7.8 L-78 -7.85 Q-78 -14.5 -73.3 -19.25 -68.6 -24.05 -62 -24 L62 -24 Q68.6 -24.05 73.3 -19.25";
const FACE =
  "M71.75 -19.3 Q75.4 -15.6 75.65 -10.45 L75.65 7.55 Q75.65 13.05 71.75 17.05 67.85 20.95 62.35 21 L-62.35 21 Q-67.85 20.95 -71.75 17.05 -75.65 13.05 -75.65 7.55 L-75.65 -10.45 Q-75.45 -15.6 -71.75 -19.3 -67.85 -23.25 -62.35 -23.25 L62.35 -23.25 Q67.85 -23.25 71.75 -19.3";
const GLINT =
  "M-73.15 -9.6 L-73.2 -8.15 -73.2 7.9 Q-73.25 12.9 -70.3 16.7 L-70.95 16.05 Q-74.5 12.45 -74.45 7.5 L-74.45 -10.7 Q-74.3 -15.35 -70.95 -18.65 -67.5 -22.2 -62.65 -22.2 -66.2 -21.25 -69 -18.45 -72.7 -14.7 -73.15 -9.65 L-73.2 -9.65 -73.2 -9.6 -73.15 -9.6";

export default function PlayNow({ label = "PLAY NOW!" }: { label?: string }) {
  return (
    <svg viewBox="0 0 158.95 65.55" className="block h-full w-full overflow-visible" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="pn-base" gradientUnits="userSpaceOnUse" x1="0" y1="25" x2="0" y2="-25">
          <stop offset="0" stopColor="#0055b1" />
          <stop offset="0.518" stopColor="#0052af" />
          <stop offset="0.573" stopColor="#0162ba" />
          <stop offset="1" stopColor="#2483c1" />
        </linearGradient>
        <linearGradient id="pn-over" gradientUnits="userSpaceOnUse" x1="0" y1="25" x2="0" y2="-25">
          <stop offset="0" stopColor="#04abf2" />
          <stop offset="0.227" stopColor="#0267ca" />
          <stop offset="0.518" stopColor="#0052af" />
          <stop offset="0.573" stopColor="#0162ba" />
          <stop offset="0.69" stopColor="#2688d6" />
          <stop offset="1" stopColor="#58bbfc" />
        </linearGradient>
      </defs>
      {/* the rim: dark edge, light-blue lip */}
      <path
        d="M7.45 58.7 L5.35 56.35 Q0.35 50.05 0.35 41.25 L0.35 21.75 Q0.35 12.95 5.35 6.65 10.35 0.3 17.3 0.35 L141.15 0.35 Q148.15 0.3 153.15 6.65 157 11.55 157.9 17.95 156.65 13.95 154.05 10.65 L154.05 10.6 Q149.2 4.35 142.35 4.5 L19.7 4.5 Q12.9 4.35 7.95 10.6 L7.95 10.65 Q3.1 16.75 3.1 25.4 L3.1 44.5 Q3.1 52.7 7.45 58.7"
        fill="#05347a"
      />
      <path
        d="M7.45 58.7 Q3.1 52.7 3.1 44.5 L3.1 25.4 Q3.1 16.75 7.95 10.65 L7.95 10.6 Q12.9 4.35 19.7 4.5 L142.35 4.5 Q149.2 4.35 154.05 10.6 L154.05 10.65 Q156.65 13.95 157.9 17.95 158.95 21.4 158.95 25.4 L158.95 44.5 Q158.9 53.15 154.05 59.35 149.2 65.45 142.35 65.55 L19.7 65.55 Q12.9 65.45 7.95 59.35 L7.45 58.7"
        fill="#00ccff"
      />
      <g transform="matrix(1 0 0 1.275 79.65 32.65)" opacity="0.8516">
        <path d={PILL} fill="#003366" fillOpacity="0.851" />
        <path d={FACE} fill="url(#pn-base)" opacity="0.851" />
        <path d={GLINT} fill="#2dd3fd" fillOpacity="0.851" />
      </g>
      <g className="pg-playnow-over" transform="matrix(1 0 0 1.2774 79.65 32.65)">
        <path d={PILL} fill="#003366" fillOpacity="0.851" />
        <path d={FACE} fill="url(#pn-over)" opacity="0.851" />
        <path d={GLINT} fill="#2dd3fd" fillOpacity="0.851" />
      </g>
      <g transform="translate(80.5 33)">
        <g className="pg-playnow-label">
          <text
            y="7.4"
            transform="scale(1 1.15)"
            textAnchor="middle"
            fontSize="18"
            fill="#fff"
            stroke="#000"
            strokeWidth="3"
            strokeLinejoin="round"
            paintOrder="stroke"
            className="pg-comic"
            style={{ letterSpacing: 0 }}
          >
            {label}
          </text>
        </g>
      </g>
    </svg>
  );
}
