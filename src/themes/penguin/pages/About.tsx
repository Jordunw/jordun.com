"use client";

import { useEffect, useState } from "react";
import type { Content } from "@/content";
import { ClockIcon, PinIcon } from "../art/Icons";
import Character from "../art/Character";
import { ActionBadge, ArrowLink, Rich, Sheet, Widget } from "../ui";

/** The current time, ticking. Null until mounted, so the server and the first client render agree. */
function useNow(every = 10_000) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), every);
    return () => clearInterval(t);
  }, [every]);
  return now;
}

function TimeZone({ content }: { content: Content }) {
  const now = useNow();
  const fmt = (o: Intl.DateTimeFormatOptions) =>
    now
      ? new Intl.DateTimeFormat("en-US", {
          timeZone: content.timezone,
          ...o,
        }).format(now)
      : null;
  const time = fmt({ hour: "numeric", minute: "2-digit", hour12: true });
  const [hm, period] = time ? time.split(" ") : ["--:--", ""];
  return (
    <Widget icon={<ClockIcon />} title={`${content.firstName}'s Time Zone`}>
      <div className="rounded-xl border-[3px] border-[#1b1b1b] bg-[#023a69] px-3 py-2 text-center shadow-[inset_0_2px_6px_rgba(0,0,0,0.5)]">
        <span className="pg-display text-[38px] leading-none text-[#7fe0ff] tabular-nums">
          {hm}
        </span>
        <span className="pg-display ml-1 text-[16px] text-[#ffcc1a]">
          {period}
        </span>
      </div>
      <p className="mt-2 text-center text-[12px] font-bold italic text-[#7a5b12]">
        {fmt({ weekday: "long" }) ?? " "} in {content.location}
      </p>
    </Widget>
  );
}

export default function About({ content }: { content: Content }) {
  const facts: [string, string][] = [
    ["Role", content.role],
    ["School", content.school],
    ["My Igloo", content.location],
  ];
  return (
    <Sheet
      title="About Me"
      action={
        <ActionBadge
          to={{ href: content.links.resume, external: true }}
          label="Resumé"
          character="auntArctic"
        />
      }
    >
      <div className="grid gap-6 md:grid-cols-[1fr_250px]">
        <section className="pg-cream relative p-6 md:pr-44">
          <h2 className="pg-display text-[28px] leading-tight text-[var(--pg-title)]">
            Hi, I&apos;m {content.firstName}!
          </h2>
          <p className="mt-3 text-[14px] leading-relaxed">
            <Rich parts={content.about} />
          </p>
          <dl className="mt-5 divide-y-2 divide-[#f3e3a1] rounded-xl border-2 border-[#e6c766] bg-white/70">
            {facts.map(([k, v]) => (
              <div key={k} className="flex items-baseline gap-3 px-3 py-2">
                <dt className="w-24 shrink-0 text-[11px] font-bold uppercase tracking-wide text-[#c06a00]">
                  {k}
                </dt>
                <dd className="text-[13px] font-bold text-[var(--pg-title)]">
                  {v}
                </dd>
              </div>
            ))}
          </dl>
          <Character
            id="herbert"
            className="absolute bottom-0 right-4 hidden h-[200px] w-auto max-w-none md:block hover:scale-110 transition-transform duration-300"
          />
        </section>
        <aside className="space-y-5">
          <TimeZone content={content} />
          <Widget icon={<PinIcon />} title="Find Me Elsewhere">
            <ul className="space-y-2">
              <li>
                <ArrowLink to={{ href: content.links.github, external: true }}>
                  GitHub
                </ArrowLink>
              </li>
              <li>
                <ArrowLink
                  to={{ href: content.links.linkedin, external: true }}
                >
                  LinkedIn
                </ArrowLink>
              </li>
              <li>
                <ArrowLink to={{ href: `mailto:${content.links.email}` }}>
                  Email
                </ArrowLink>
              </li>
            </ul>
          </Widget>
        </aside>
      </div>
      <section className="pg-ice mt-6 flex flex-wrap items-center gap-x-8 gap-y-3 px-6 py-4">
        <h2 className="pg-display text-[20px] text-[#0052ae]">
          Where to next?
        </h2>
        <ArrowLink to={{ page: "experience" }}>My experience</ArrowLink>
        <ArrowLink to={{ page: "projects" }}>My projects</ArrowLink>
        <ArrowLink to={{ page: "contact" }}>Get in touch</ArrowLink>
      </section>
    </Sheet>
  );
}
