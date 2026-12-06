"use client";

import type { ComponentProps } from "react";
import type { Content } from "@/content";
import Island, { Clouds } from "../art/Island";
import Penguin from "../art/Penguin";
import { TLink, type Target } from "../ui";

const HERO_BG =
  "linear-gradient(to bottom, #0a5ea7 0%, #1a6db6 43%, #9fd8f2 43.6%, #2aa6d0 44.4%, #0186b1 47%, #0186b1 100%)";

/** Split a title over two lines of about equal length. */
function twoLines(title: string): [string, string] {
  const words = title.split(" ");
  let best: [string, string] = [title, ""];
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(" ");
    const b = words.slice(i).join(" ");
    if (Math.abs(a.length - b.length) < bestDiff) [best, bestDiff] = [[a, b], Math.abs(a.length - b.length)];
  }
  return best;
}

type Card = { title: string; blurb: string; cta: string; to: Target; penguin: ComponentProps<typeof Penguin> };

function Card({ card }: { card: Card }) {
  return (
    <div className="flex flex-col">
      <TLink to={card.to} className="group pg-frame relative mt-10 block h-[112px]" aria-label={card.title}>
        {/* the penguin stands in the frame and pokes out of its top */}
        <span className="absolute inset-x-0 bottom-0 top-[-70px] [clip-path:inset(0_3px_3px_3px_round_0_0_11px_11px)]">
          <Penguin {...card.penguin} className="absolute bottom-[-36px] left-1/2 h-[184px] w-auto -translate-x-1/2 transition-transform duration-150 group-hover:-translate-y-1.5" />
        </span>
      </TLink>
      <h2 className="pg-display pg-soft-shadow mt-3 text-[24px] leading-tight text-white">{card.title}</h2>
      <p className="mt-1 flex-1 text-[13px] leading-snug text-[#e6f7fd]">{card.blurb}</p>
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
      blurb: "Meet the penguin behind the keyboard: who I am and where I study.",
      cta: "Learn more",
      to: { page: "about" },
      penguin: { color: "#2a7fd4", accessories: ["scarf"], wave: true },
    },
    {
      title: "Experience",
      blurb: "The places I've worked and what I built while I was there.",
      cta: "See my jobs",
      to: { page: "experience" },
      penguin: { color: "#3aa84b", accessories: ["tie"], accent: "#2f62c0" },
    },
    {
      title: "Projects",
      blurb: "Things I've built in my spare time, from synths to stats.",
      cta: "Check it out",
      to: { page: "projects" },
      penguin: { color: "#f08a24", accessories: ["hardhat", "wrench"], wave: true },
    },
    {
      title: "Résumé",
      blurb: "The whole story on one page. Opens as a PDF.",
      cta: "Open résumé",
      to: { href: content.links.resume, external: true },
      penguin: { color: "#d8343a", accessories: ["paper"], wave: true },
    },
    {
      title: "Contact",
      blurb: "Send me a message, or find me on GitHub and LinkedIn.",
      cta: "Say hi",
      to: { page: "contact" },
      penguin: { color: "#8a55c8", accessories: ["mailbag"] },
    },
  ];
  return (
    <>
      <section className="relative overflow-hidden" style={{ background: HERO_BG }}>
        <Clouds side="left" />
        <Clouds side="right" />
        <div className="relative mx-auto max-w-[1000px]">
          <Island featured={featured && { href: featured.href, lines: twoLines(featured.title) }} />
        </div>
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
