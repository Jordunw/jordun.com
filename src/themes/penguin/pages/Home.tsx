"use client";

import type { Content } from "@/content";
import Character, { type CharacterId } from "../art/Character";
import HomeScene, { type HomeLines } from "../scenes/HomeScene";
import { TLink, type Target } from "../ui";

/** What the penguins in the scene say when you point at them. */
const LINES: HomeLines = {
  front: "Hi! Press Play Now to explore!",
  // hints about the map (Play Now), a new one each time
  side: [
    "Psst... the resumé is in the ski lodge!",
    "Dig around the mine to see past jobs!",
    "The dojo is full of projects. Hi-yah!",
    "Want to say hi? Head down to the dock!",
    "There's a ball to kick in the igloo!",
  ],
  chat: [
    "Did you see the new project?",
    "The Deadlock one? It's on the badge!",
    "Forest built this whole site too.",
    "He even has his own igloo? Neat!",
  ],
  badge: ["NEW", "PROJECT!"],
};

/**
 * A character standing in a card's frame: how tall it is drawn, how far its feet go below the frame (hidden),
 * and how far right of center it stands, in pixels.
 */
type Pose = { id: CharacterId; height: number; sink: number; x?: number };

type Card = {
  title: string;
  blurb: string;
  cta: string;
  to: Target;
  character: Pose;
};

function Card({ card }: { card: Card }) {
  return (
    <div className="flex flex-col">
      <TLink
        to={card.to}
        className="group pg-frame relative mt-10 block h-[112px]"
        aria-label={card.title}
      >
        {/* the character stands in the frame and pokes out of its top */}
        <span className="absolute inset-x-0 bottom-0 top-[-70px] [clip-path:inset(0_3px_3px_3px_round_0_0_11px_11px)]">
          <Character
            id={card.character.id}
            className="absolute w-auto max-w-none -translate-x-1/2 transition-transform duration-150 group-hover:-translate-y-1.5"
            style={{
              height: card.character.height,
              bottom: -card.character.sink,
              left: `calc(50% + ${card.character.x ?? 0}px)`,
            }}
          />
        </span>
      </TLink>
      <h2 className="pg-display pg-soft-shadow mt-3 text-[24px] leading-tight text-white">
        {card.title}
      </h2>
      <p className="mt-1 flex-1 text-[13px] leading-snug text-[#e6f7fd]">
        {card.blurb}
      </p>
      <TLink to={card.to} className="pg-learn mt-3">
        {card.cta}
      </TLink>
    </div>
  );
}

export default function Home({ content }: { content: Content }) {
  const featured = content.projects.find((p) => p.featured);
  const cards: Card[] = [
    {
      title: "About Me",
      blurb: "Don't share this information with the EPF.",
      cta: "Learn more",
      to: { page: "about" },
      character: { id: "herbert", height: 240, sink: 66 },
    },
    {
      title: "Experience",
      blurb: "The places I've worked and what I built while I was there.",
      cta: "See my jobs",
      to: { page: "experience" },
      character: { id: "rockhopper", height: 230, sink: 60 },
    },
    {
      title: "Projects",
      blurb:
        "Things I've built in my spare time, from synths to stat analysis.",
      cta: "Check it out",
      to: { page: "projects" },
      character: { id: "gary", height: 215, sink: 50, x: 12 },
    },
    {
      title: "Resumé",
      blurb:
        "Not as interesting as the Club Penguin Times, but still worth a look. Opens as a PDF.",
      cta: "Open resumé",
      to: { href: content.links.resume, external: true },
      character: { id: "auntArctic", height: 230, sink: 60 },
    },
    {
      title: "Contact",
      blurb: "Send me a message, or find me on GitHub and LinkedIn.",
      cta: "Say hi",
      to: { page: "contact" },
      character: { id: "rookie", height: 230, sink: 60 },
    },
  ];
  return (
    <>
      <section className="pg-hero relative overflow-hidden">
        <HomeScene
          lines={LINES}
          badge={
            featured && {
              href: featured.href,
              label: `New project: ${featured.title}`,
            }
          }
        />
      </section>
      <section className="relative z-10 mx-auto max-w-[920px] px-2 pb-10 pt-4">
        <div className="pg-cards grid grid-cols-2 gap-x-4 gap-y-6 px-4 pb-6 pt-2 sm:px-6 lg:grid-cols-5 lg:gap-x-5">
          {cards.map((c) => (
            <Card key={c.title} card={c} />
          ))}
        </div>
      </section>
    </>
  );
}
