"use client";

import type { ComponentType, SVGProps } from "react";
import type { Content, Project } from "@/content";
import { BrowserArt, ChartArt, GearArt, KeysArt } from "../art/Icons";
import { ActionBadge, ArrowLink, ScriptHeading, Sheet, TLink, type Target } from "../ui";

// Tile art per project, matched on its link; anything new gets the gear until it has art of its own.
const ART: [string, ComponentType<SVGProps<SVGSVGElement>>][] = [
  ["synthesizer", KeysArt],
  ["jordun.com", BrowserArt],
  ["deadlock", ChartArt],
];
const artFor = (p: Project) => ART.find(([k]) => p.href.includes(k))?.[1] ?? GearArt;
const targetFor = (p: Project): Target => ({ href: p.href, external: p.kind === "repo" });

function Tile({ project }: { project: Project }) {
  const Art = artFor(project);
  return (
    <TLink to={targetFor(project)} className="group block text-center">
      <span className="block overflow-hidden rounded-2xl border-[3px] border-[#1b1b1b] transition-transform duration-150 group-hover:-translate-y-1">
        <Art className="block h-auto w-full" />
      </span>
      <span className="pg-caption relative -mt-4 inline-block px-4 py-1 text-[13px] font-bold text-[#5a3d00]">{project.title}</span>
      {project.summary && <span className="mt-2 block text-[12px] leading-snug text-[#5b4a1c]">{project.summary}</span>}
    </TLink>
  );
}

export default function Projects({ content }: { content: Content }) {
  const featured = content.projects.find((p) => p.featured) ?? content.projects[0];
  const FeaturedArt = artFor(featured);
  return (
    <Sheet
      title="Projects"
      action={
        <ActionBadge
          to={{ href: content.links.github, external: true }}
          label="GitHub"
          penguin={{ color: "#f08a24", accessories: ["hardhat"] }}
        />
      }
    >
      <section className="pg-ice grid items-center gap-6 p-6 md:grid-cols-[1fr_320px]">
        <div>
          <p className="text-[12px] font-bold uppercase tracking-wide text-[#d9480f]">Featured project</p>
          <h2 className="pg-display mt-1 text-[30px] leading-tight text-[#0052ae]">{featured.title}</h2>
          {featured.summary && <p className="mt-3 text-[14px] leading-relaxed">{featured.summary}</p>}
          <ArrowLink to={targetFor(featured)} className="mt-5">
            {featured.kind === "repo" ? "View it on GitHub" : "Open it"}
          </ArrowLink>
        </div>
        <TLink to={targetFor(featured)} className="block rotate-2 border-[6px] border-white shadow-[0_3px_8px_rgba(1,58,105,0.35)] transition-transform hover:rotate-0">
          <FeaturedArt className="block h-auto w-full" />
        </TLink>
      </section>
      <section className="pg-cream mt-6 p-6">
        <ScriptHeading>Stuff I&apos;ve Built</ScriptHeading>
        <div className="mt-5 grid gap-6 sm:grid-cols-2 md:grid-cols-3">
          {content.projects.map((p) => (
            <Tile key={p.href} project={p} />
          ))}
        </div>
      </section>
    </Sheet>
  );
}
