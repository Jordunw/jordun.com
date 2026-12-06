"use client";

import type { AnchorHTMLAttributes, ReactNode } from "react";
import type { Inline } from "@/content";
import { Arrow } from "./art/Icons";
import Character, { type CharacterId } from "./art/Character";
import { PageLink, type PageId } from "./nav";

/** Where a link goes: one of the theme's pages, or a URL (external ones open in a new tab). */
export type Target = { page: PageId; params?: Record<string, string> } | { href: string; external?: boolean };

export function TLink({ to, ...rest }: { to: Target } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  if ("page" in to) return <PageLink page={to.page} params={to.params} {...rest} />;
  const ext = to.external ? { target: "_blank", rel: "noopener noreferrer" } : {};
  return <a href={to.href} {...ext} {...rest} />;
}

/** Bold blue link behind an orange arrow button ("Read More"). */
export function ArrowLink({ to, children, className = "" }: { to: Target; children: ReactNode; className?: string }) {
  return (
    <TLink to={to} className={`group inline-flex items-center gap-2 text-[14px] font-bold text-[var(--pg-link)] ${className}`}>
      <span className="pg-arrow-icon transition-transform group-hover:translate-x-0.5">
        <Arrow className="h-3.5 w-4" />
      </span>
      <span className="group-hover:underline">{children}</span>
    </TLink>
  );
}

/** The glossy light-blue badge in a page's title band, with a character peeking out of its left end. */
export function ActionBadge({ to, label, character }: { to: Target; label: string; character: CharacterId }) {
  return (
    <TLink to={to} className="pg-badge relative flex h-[50px] items-center gap-2 pl-[70px] pr-4 text-[12px] font-bold uppercase tracking-wide text-[#1c5aa0]">
      <Character id={character} className="absolute bottom-0.5 left-3 h-[62px] w-auto max-w-none" />
      {label}
      <Arrow className="h-3.5 w-4 [&_path]:fill-[#1c5aa0] [&_path]:stroke-[#1c5aa0]" />
    </TLink>
  );
}

/** A subpage: the white sheet with its cream title band. */
export function Sheet({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="relative z-10 px-2 md:px-0">
      <article className="pg-sheet mx-auto min-h-[680px] max-w-[904px]">
        <div className="pg-titleband flex flex-wrap items-center justify-between gap-4 px-5 py-4 md:px-8">
          <h1 className="pg-display text-[30px] leading-tight text-[var(--pg-title)] md:text-[36px]">{title}</h1>
          {action}
        </div>
        <div className="px-4 py-6 md:px-8 md:py-8">{children}</div>
      </article>
    </div>
  );
}

/** A sidebar widget: a cream panel with an icon and a blue title. */
export function Widget({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="pg-cream p-4">
      <h2 className="pg-display flex items-center gap-2 text-[20px] leading-tight text-[var(--pg-title)]">
        <span className="h-9 w-9 shrink-0">{icon}</span>
        {title}
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

/** A script-style section heading ("Stuff to Do"). */
export function ScriptHeading({ children }: { children: ReactNode }) {
  return <h2 className="pg-comic pg-outline-thin inline-block -skew-x-6 text-[30px] leading-none text-white">{children}</h2>;
}

/** Prose with inline links. */
export function Rich({ parts }: { parts: Inline[] }) {
  return (
    <>
      {parts.map((p, i) =>
        typeof p === "string" ? (
          <span key={i}>{p}</span>
        ) : (
          <a key={i} href={p.href} className="font-bold text-[var(--pg-link)] hover:underline">
            {p.text}
          </a>
        ),
      )}
    </>
  );
}
