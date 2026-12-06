// Snowbanks on the horizon at the page's left and right edges, behind a subpage's sheet (visible on wide screens).

const Bank = ({ flip }: { flip?: boolean }) => (
  <svg
    viewBox="0 0 320 110"
    aria-hidden="true"
    className={`absolute top-[262px] hidden w-[320px] xl:block ${flip ? "right-0 -scale-x-100" : "left-0"}`}
  >
    <path d="M0 110 V 52 C 26 30 70 18 128 22 C 190 26 246 44 300 82 L 320 110 Z" fill="#8ccbe9" />
    <path d="M0 64 C 30 40 74 30 130 34 C 186 38 238 54 286 86 C 240 70 190 58 132 56 C 76 54 32 66 0 86 Z" fill="#cbe8f7" />
    <path d="M0 60 V 40 C 28 16 72 4 130 8 C 196 12 250 34 296 74 C 246 54 190 42 130 40 C 74 38 30 50 0 60 Z" fill="#fff" />
    <ellipse cx="70" cy="22" rx="46" ry="16" fill="#fff" />
  </svg>
);

export default function IceEdges() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-0">
      <Bank />
      <Bank flip />
    </div>
  );
}
