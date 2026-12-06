"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Stage } from "./player";
import type { Movie } from "./types";

const cache = new Map<string, Promise<Movie>>();

/** Fetch a converted movie (public/penguin/*.json), once per page load. */
export function loadMovie(url: string): Promise<Movie> {
  let p = cache.get(url);
  if (!p) {
    p = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`${url}: ${r.status}`);
      return r.json() as Promise<Movie>;
    });
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return p;
}

export interface SceneContext {
  stage: Stage;
  movies: Movie[];
  /** The visitor prefers reduced motion: the stage is not ticking, so only step it on purpose. */
  reducedMotion: boolean;
}

interface Props {
  /** Movie URLs, handed to `setup` in the same order. */
  movies: string[];
  /** Builds the scene; may return a cleanup function. */
  setup: (ctx: SceneContext) => void | (() => void);
  viewBox: string;
  /** CSS font-family for each font name the movies use. */
  fonts?: Record<string, string>;
  className?: string;
  style?: CSSProperties;
  svgClassName?: string;
  svgStyle?: CSSProperties;
  /** Shown until the scene is ready, and instead of it without JavaScript: a picture of the first frame. */
  fallback?: ReactNode;
  /** Overlay content (tooltips), positioned over the stage. */
  children?: ReactNode;
  /** For a scene with links in it: names it for screen readers. Without one, the scene is hidden from them. */
  label?: string;
}

/** A Flash scene: fetches its movies, builds it with `setup`, and plays it while it is on screen. */
export default function FlashStage({ movies, setup, viewBox, fonts, className, style, svgClassName, svgStyle, fallback, children, label }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [ready, setReady] = useState(false);
  const setupRef = useRef(setup);
  setupRef.current = setup;
  const key = movies.join("|");
  const fontKey = JSON.stringify(fonts ?? {});

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    let alive = true;
    let stage: Stage | null = null;
    let cleanup: void | (() => void);
    let observer: IntersectionObserver | null = null;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const families: Record<string, string> = JSON.parse(fontKey);
    Promise.all([
      Promise.all(key.split("|").map(loadMovie)),
      Promise.all(Object.values(families).map((f) => document.fonts.load(`16px ${f}`).catch(() => []))),
    ]).then(([loaded]) => {
      if (!alive) return;
      stage = new Stage(svg, { fonts: families, fps: loaded[0]?.fps });
      cleanup = setupRef.current({ stage, movies: loaded, reducedMotion });
      setReady(true);
      if (reducedMotion) return;
      observer = new IntersectionObserver(([e]) => (e.isIntersecting ? stage?.start() : stage?.stop()));
      observer.observe(svg);
    }, (err) => console.error("could not load the scene", err));
    return () => {
      alive = false;
      observer?.disconnect();
      if (typeof cleanup === "function") cleanup();
      stage?.destroy();
      setReady(false);
    };
  }, [key, fontKey]);

  return (
    <div className={className} style={style}>
      {fallback && <div className={`pointer-events-none absolute inset-0 ${ready ? "invisible" : ""}`}>{fallback}</div>}
      <svg
        ref={svgRef}
        viewBox={viewBox}
        className={svgClassName}
        style={{ ...svgStyle, visibility: ready ? undefined : "hidden" }}
        {...(label ? { role: "group", "aria-label": label } : { "aria-hidden": true, focusable: false })}
      />
      {children}
    </div>
  );
}
