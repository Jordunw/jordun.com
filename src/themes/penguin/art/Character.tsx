// The Club Penguin characters (public/penguin/characters/, web-sized by scripts/characters.py from the full-size
// art in assets/characters/). Transparent, full length, 480 pixels tall, with a 960-pixel @2x copy.

export const CHARACTERS = {
  herbert: { name: "Herbert", width: 255 },
  rockhopper: { name: "Rockhopper", width: 334 },
  gary: { name: "Gary", width: 377 },
  auntArctic: { name: "Aunt Arctic", width: 288 },
  rookie: { name: "Rookie", width: 300 },
  klutzy: { name: "Klutzy", width: 706 },
} as const;

export type CharacterId = keyof typeof CHARACTERS;

const FILE: Record<CharacterId, string> = {
  herbert: "herbert",
  rockhopper: "rockhopper",
  gary: "gary",
  auntArctic: "aunt_arctic",
  rookie: "rookie",
  klutzy: "klutzy",
};

/** A character, decorative (no alt text). Size it with a height class and `w-auto`. */
export default function Character({
  id,
  className,
  style,
}: {
  id: CharacterId;
  className?: string;
  style?: React.CSSProperties;
}) {
  const src = `/penguin/characters/${FILE[id]}`;
  return (
    // a plain <img>: next/image can't offer the 2x file without its image optimizer, which this site doesn't use
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`${src}.webp`}
      srcSet={`${src}.webp 1x, ${src}@2x.webp 2x`}
      alt=""
      width={CHARACTERS[id].width}
      height={480}
      draggable={false}
      decoding="async"
      className={className}
      style={style}
    />
  );
}
