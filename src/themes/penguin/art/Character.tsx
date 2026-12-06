import Image from "next/image";

// The Club Penguin characters (public/penguin/characters/, web-sized by scripts/characters.py from the full-size
// art in assets/characters/). Transparent, full length, 480 pixels tall.

export const CHARACTERS = {
  herbert: { name: "Herbert", width: 255 },
  rockhopper: { name: "Rockhopper", width: 334 },
  gary: { name: "Gary", width: 377 },
  auntArctic: { name: "Aunt Arctic", width: 288 },
  rookie: { name: "Rookie", width: 300 },
} as const;

export type CharacterId = keyof typeof CHARACTERS;

const FILE: Record<CharacterId, string> = {
  herbert: "herbert",
  rockhopper: "rockhopper",
  gary: "gary",
  auntArctic: "aunt_arctic",
  rookie: "rookie",
};

/** A character, decorative (no alt text). Size it with a height class and `w-auto`. */
export default function Character({ id, className, style }: { id: CharacterId; className?: string; style?: React.CSSProperties }) {
  return (
    <Image
      src={`/penguin/characters/${FILE[id]}.webp`}
      alt=""
      width={CHARACTERS[id].width}
      height={480}
      unoptimized
      draggable={false}
      className={className}
      style={style}
    />
  );
}
