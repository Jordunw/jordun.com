"use client";

// The theme's pages are /?page=<id>. The server renders the right page from the URL (the home page renders per
// request), and clicks move between pages with history.pushState: instant, and Next keeps useSearchParams in
// sync with it, so Back and Forward work. Without JavaScript the links are ordinary page loads.
import { useSearchParams } from "next/navigation";
import type { AnchorHTMLAttributes } from "react";

export const PAGES = ["home", "about", "experience", "projects", "contact", "map", "igloo", "stage"] as const;
export type PageId = (typeof PAGES)[number];

/** The page the URL names, or home. */
export function usePage(): PageId {
  const page = useSearchParams().get("page");
  return (PAGES as readonly string[]).includes(page ?? "") ? (page as PageId) : "home";
}

export function hrefFor(page: PageId, params?: Record<string, string>): string {
  const q = new URLSearchParams(page === "home" ? {} : { page });
  for (const [k, v] of Object.entries(params ?? {})) q.set(k, v);
  const s = q.toString();
  return s ? `/?${s}` : "/";
}

type Click = Pick<MouseEvent, "defaultPrevented" | "button" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey" | "preventDefault">;

/** A click handler (React or DOM) that moves to `href` in place, leaving modified clicks (new tab etc.) to the browser. */
export function navigate(e: Click, href: string) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  go(href);
}

/** Move to `href` in place. */
export function go(href: string) {
  window.history.pushState(null, "", href);
  window.scrollTo(0, 0);
}

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  page: PageId;
  params?: Record<string, string>;
  current?: boolean;
};

/** A link to one of the theme's pages. */
export function PageLink({ page, params, current, onClick, ...rest }: LinkProps) {
  const href = hrefFor(page, params);
  return (
    <a
      {...rest}
      href={href}
      aria-current={current ? "page" : rest["aria-current"]}
      onClick={(e) => {
        onClick?.(e);
        navigate(e, href);
      }}
    />
  );
}

/** URL-safe id for a job or project, from its name. */
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
