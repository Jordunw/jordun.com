"use client";

import { Fragment, useState } from "react";
import type { Content } from "@/content";
import { useSetTheme } from "../ThemePicker";
import { PICKABLE } from "../themes";
import { MonitorBadge } from "./art/Badges";
import PlayNow from "./art/PlayNow";
import Wordmark from "./art/Wordmark";
import { PageLink, type PageId } from "./nav";
import { setOriginal, useZoom } from "./zoom";
import { TLink, type Target } from "./ui";

export type StripItem = { label: string; to: Target; active?: boolean };
/** The navy strip under the nav: a scrolling ticker on the home page, a sub-nav elsewhere. */
export type Strip = { ticker: string[] } | { links: StripItem[] };

const TABS: [PageId, string][] = [
  ["about", "About"],
  ["experience", "Experience"],
  ["projects", "Projects"],
  ["contact", "Contact"],
];

function Logo({ content, small }: { content: Content; small?: boolean }) {
  const last = content.name.slice(content.firstName.length).trim();
  return (
    <PageLink
      page="home"
      aria-label={`${content.name}: home`}
      className={`block ${small ? "w-[150px]" : "w-[176px] md:w-[196px]"}`}
    >
      <Wordmark first={content.firstName} last={last} glow={!small} />
    </PageLink>
  );
}

function ThemeSelect() {
  const setTheme = useSetTheme();
  const [open, setOpen] = useState(false);
  if (PICKABLE.length < 2) return <div className="h-[30px]" />;
  return (
    <div
      className="relative z-30"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="pg-select-tab px-5 pb-1.5 pt-1 text-[12px] font-bold text-[#023a69]"
      >
        Theme Select <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <ul className="absolute left-1/2 top-full mt-1 w-44 -translate-x-1/2 overflow-hidden rounded-lg border-2 border-[#8fc0e6] bg-white text-[13px] shadow-lg">
          {PICKABLE.map(([id, t]) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => setTheme(id)}
                aria-current={id === "penguin" ? "true" : undefined}
                className="block w-full px-3 py-2 text-left font-bold text-[#0b5bb5] hover:bg-[#e6f5f9] aria-[current]:bg-[#fefde1]"
              >
                {t.label}
                {id === "penguin" && (
                  <span className="float-right text-[#3aa84b]">✓</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function StripBar({ strip }: { strip: Strip }) {
  if ("ticker" in strip) {
    const items = strip.ticker.map((t, i) => (
      <span key={i} className="px-6">
        <span className="text-[var(--pg-accent)]">★</span> {t}
      </span>
    ));
    return (
      <div className="pg-strip flex h-10 items-center overflow-hidden text-[12px] font-bold uppercase tracking-wide text-white">
        <p className="sr-only">{strip.ticker.join(". ")}</p>
        <div className="pg-ticker-track" aria-hidden="true">
          {items}
          {items}
        </div>
      </div>
    );
  }
  return (
    <nav
      aria-label="Section"
      className="pg-strip flex min-h-10 flex-wrap items-center justify-center gap-y-1 px-4 py-2 text-[12px] font-bold text-white"
    >
      {strip.links.map((l, i) => (
        <Fragment key={l.label}>
          {i > 0 && <span className="px-1.5 text-[var(--pg-orange)]">|</span>}
          <TLink
            to={l.to}
            className={l.active ? "text-[var(--pg-accent)]" : ""}
            aria-current={l.active ? "true" : undefined}
          >
            {l.label}
          </TLink>
        </Fragment>
      ))}
    </nav>
  );
}

export function Header({
  content,
  page,
  strip,
}: {
  content: Content;
  page: PageId;
  strip: Strip;
}) {
  return (
    <header className="pg-header relative z-20">
      <div className="mx-auto grid max-w-[960px] grid-cols-[minmax(0,1fr)_auto] items-end gap-x-3 px-3 pt-2 md:h-[122px] md:grid-cols-[196px_minmax(0,1fr)_176px] md:grid-rows-[60px_62px] md:pt-0">
        <div className="col-start-1 row-start-1 self-center py-2 md:row-span-2 md:pb-4">
          <Logo content={content} />
        </div>
        <div className="col-start-2 row-start-1 flex flex-col items-center gap-3 self-start md:col-start-3 md:row-span-2">
          <ThemeSelect />
          <PageLink
            page="map"
            aria-label="Play now: open the island map"
            className="pg-playnow mb-2 block h-[60px] w-[146px] md:h-[66px] md:w-[159px]"
          >
            <PlayNow />
          </PageLink>
        </div>
        <nav
          aria-label="Main"
          className="col-span-2 row-start-2 flex flex-wrap justify-center gap-x-1 self-end pb-1 pt-2 md:col-span-1 md:col-start-2 md:row-start-1 md:pt-0"
        >
          {TABS.map(([id, label]) => (
            <PageLink
              key={id}
              page={id}
              current={page === id}
              className="pg-tab pg-display pg-soft-shadow text-[17px] text-white sm:text-[19px] md:text-[21px]"
            >
              {label}
            </PageLink>
          ))}
        </nav>
        <div className="col-span-2 row-start-3 mt-1 min-w-0 md:col-span-1 md:col-start-2 md:row-start-2 md:mt-0">
          <StripBar strip={strip} />
        </div>
      </div>
    </header>
  );
}

/** The "best viewed at 1024×768" monitor: switches between the page fitted to the window and its original size. */
function SizeToggle() {
  const { zoom, original } = useZoom();
  const label = original
    ? "Click to fit the page to screen"
    : "Click to view the page at its original 1024×768 size";
  return (
    <button
      type="button"
      onClick={() => setOriginal(!original)}
      title={label}
      aria-label={label}
      className="pg-sizetoggle h-14 w-14 shrink-0 transition-transform duration-100 hover:-translate-y-1"
    >
      <MonitorBadge
        aria-hidden="true"
        className="h-full w-full"
        lines={original ? ["1024", "×768"] : ["Fit to", "screen"]}
      />
    </button>
  );
}

export function Footer({ content }: { content: Content }) {
  const { github, linkedin, email, resume } = content.links;
  const links: [string, string, boolean?][] = [
    ["GitHub", github],
    ["LinkedIn", linkedin],
    ["Email", `mailto:${email}`],
    ["Resumé", resume, true],
  ];
  return (
    <footer className="relative z-10 flex flex-1 flex-col px-2">
      {/* stretches to the bottom of the window on short pages */}
      <div className="pg-footer mx-auto grid w-full max-w-[960px] flex-1 content-start items-center gap-5 rounded-t-[44px] px-6 pb-8 pt-7 md:grid-cols-[170px_1fr_170px]">
        <div className="mx-auto">
          <Logo content={content} small />
        </div>
        <div className="text-center">
          <nav aria-label="Footer" className="text-[12px] font-bold text-white">
            {links.map(([label, href, hot], i) => (
              <Fragment key={label}>
                {i > 0 && <span className="px-2 text-[#bfe7f6]">|</span>}
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`hover:underline ${hot ? "text-[#ffe36e]" : ""}`}
                >
                  {label}
                </a>
              </Fragment>
            ))}
          </nav>
          <p className="mt-2 text-[11px] text-[#e2f5fc]">
            © {new Date().getFullYear()} {content.name}. All rights reserved.
          </p>
          <p className="mt-1 text-[10px] text-[#b5e3f3]">
            A fan-made homage to the 2011 Club Penguin website. Club Penguin and
            its art belong to Disney; this site is not affiliated with or
            endorsed by Disney.
          </p>
        </div>
        <div className="flex items-end justify-center gap-3">
          <SizeToggle />
          <div className="flex h-14 w-[74px] flex-col items-center justify-center rounded-md border-[3px] border-[#1b1b1b] bg-white leading-none">
            <span className="text-[8px] font-bold tracking-wide text-[#555]">
              BUILT WITH
            </span>
            <span className="pg-display mt-1 text-[16px] text-black">
              Next.js
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
