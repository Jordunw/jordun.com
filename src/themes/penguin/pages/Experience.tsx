"use client";

import type { Content, Job } from "@/content";
import { LetterBadge } from "../art/Icons";
import Character from "../art/Character";
import { PageLink, slug } from "../nav";
import { ActionBadge, ArrowLink, Sheet } from "../ui";

const COLORS = ["#2a7fd4", "#3aa84b", "#f08a24", "#8a55c8", "#d8343a"];

/** The job the URL names (?job=<company slug>), else my current job, else the first. */
export function selectedJob(content: Content, job: string | null): Job {
  const jobs = content.experience;
  return (
    jobs.find((j) => slug(j.company) === job) ??
    jobs.find((j) => !j.end) ??
    jobs[0]
  );
}

const dates = (j: Job) => `${j.start} – ${j.end ?? "Present"}`;

export default function Experience({
  content,
  job,
}: {
  content: Content;
  job: string | null;
}) {
  const sel = selectedJob(content, job);
  return (
    <Sheet
      title="Experience"
      action={
        <ActionBadge
          to={{ href: content.links.linkedin, external: true }}
          label="LinkedIn"
          character="rookie"
        />
      }
    >
      <div className="pg-ice grid overflow-hidden md:grid-cols-[230px_1fr]">
        <nav
          aria-label="Jobs"
          className="flex flex-col border-b-2 border-[#b4daf2] md:border-b-0 md:border-r-2"
        >
          {content.experience.map((j, k) => (
            <PageLink
              key={j.company}
              page="experience"
              params={{ job: slug(j.company) }}
              current={j === sel}
              className="pg-jobtab flex items-center gap-3 px-3 py-4"
            >
              <LetterBadge
                letter={j.company[0]}
                color={COLORS[k % COLORS.length]}
                className="h-11 w-11 shrink-0"
              />
              <span className="min-w-0">
                <span className="block text-[14px] font-bold leading-tight text-[var(--pg-link)]">
                  {j.company}
                </span>
                <span className="block text-[11px] text-[#4a6a86]">
                  {dates(j)}
                </span>
              </span>
            </PageLink>
          ))}
        </nav>
        <section className="relative min-h-[300px] p-6 md:pr-48">
          {!sel.end && (
            <span className="pg-display mb-2 inline-block -rotate-2 rounded-lg border-2 border-[#1b1b1b] bg-[#ffcc1a] px-3 py-0.5 text-[14px] text-[#5a3d00]">
              Current job!
            </span>
          )}
          <h2 className="pg-display text-[30px] leading-tight text-[#0052ae]">
            {sel.title}
          </h2>
          <p className="mt-2 text-[13px] font-bold text-[var(--pg-link)]">
            {sel.company} <span className="px-1 text-[#9ab8cf]">|</span>{" "}
            {dates(sel)} <span className="px-1 text-[#9ab8cf]">|</span>{" "}
            {sel.location}
          </p>
          <p className="mt-4 max-w-prose text-[14px] leading-relaxed">
            {sel.summary}
          </p>
          <ArrowLink to={{ href: sel.url, external: true }} className="mt-6">
            Visit {sel.company}
          </ArrowLink>
          <Character
            id="rockhopper"
            className="absolute bottom-3 right-5 hidden h-[200px] w-auto max-w-none md:block hover:scale-110 transition-transform duration-300"
          />
        </section>
      </div>
      {/* <section className="pg-cream mt-6 p-5">
        <h2 className="pg-display text-[20px] text-[var(--pg-title)]">
          All my jobs
        </h2>
        <ol className="mt-3 grid gap-3 sm:grid-cols-3">
          {content.experience.map((j) => (
            <li key={j.company}>
              <PageLink
                page="experience"
                params={{ job: slug(j.company) }}
                className="block rounded-xl border-2 border-[#e6c766] bg-white/70 px-3 py-2 hover:bg-white"
              >
                <span className="block text-[13px] font-bold text-[var(--pg-title)]">
                  {j.title}
                </span>
                <span className="block text-[12px] text-[#6b5313]">
                  {j.company} · {dates(j)}
                </span>
              </PageLink>
            </li>
          ))}
        </ol>
      </section> */}
      <section className="pg-ice mt-8 flex flex-col items-center gap-6 p-6 sm:flex-row">
        <Character
          id="klutzy"
          className="h-[160px] w-auto max-w-none shrink-0 hover:scale-110 transition-transform duration-300"
        />
        <div>
          <h2 className="pg-display text-[24px] text-[#0052ae]">
            I&apos;m pursuing a Bachelor&apos;s of Science in Computer Science
            at Drexel University
          </h2>
          <p className="mt-1 text-[14px]">
            I&apos;m also working towards a minor in Japanese. I graduate in
            June 2027.
          </p>
        </div>
      </section>
    </Sheet>
  );
}
