"use client";

import Image from "next/image";
import { useCallback, useRef, useState } from "react";
import FlashStage, { type SceneContext } from "../flash/FlashStage";
import type { Button, Clip } from "../flash/player";
import { burbank } from "../fonts";
import { go, hrefFor, navigate } from "../nav";
import type { Target } from "../ui";
import type { Place } from "./places";

// The 2011 island map (assets/swf/map/Map2011.swf), without its Games / Places / Shop / Pets filter. Active
// places pop out with a white outline and a tooltip when pointed at (or focused), and are links.

const W = 760;
const H = 480;
const SVG_NS = "http://www.w3.org/2000/svg";

type Tip = { label: string; x: number; y: number };

function linkFor(to: Target) {
  if ("page" in to) return { href: hrefFor(to.page, to.params), external: false };
  return { href: to.href, external: !!to.external };
}

function build({ stage, movies: [movie] }: SceneContext, places: Required<Pick<Place, "clip" | "to" | "label">>[], box: HTMLElement | null, setTip: (t: Tip | null) => void) {
  const map = stage.root.addChild(stage.createRoot(movie));
  // a hairline the movie draws around its stage, to mark the edge in the editor
  for (const k of map.children()) if (k.char === 277) k.visible = false;
  const offs: (() => void)[] = [];

  for (const place of places) {
    const clip = map.find<Clip>(`id_0.${place.clip}`);
    if (!clip) continue;
    const { href, external } = linkFor(place.to);
    const a = document.createElementNS(SVG_NS, "a");
    a.setAttribute("href", href);
    a.setAttribute("aria-label", place.label);
    a.setAttribute("class", "pg-place");
    if (external) {
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener noreferrer");
    }
    clip.wrap(a);
    const hot = (on: boolean) => {
      clip.gotoAndStop(on ? 2 : 1);
      a.classList.toggle("is-hot", on);
      if (!on || !box) return setTip(null);
      const r = clip.el.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      setTip({ label: place.label, x: ((r.left + r.width / 2 - b.left) / b.width) * 100, y: ((r.top - b.top) / b.height) * 100 });
    };
    const listen = (type: string, fn: (e: Event) => void) => {
      a.addEventListener(type, fn);
      offs.push(() => a.removeEventListener(type, fn));
    };
    listen("pointerenter", () => hot(true));
    listen("pointerleave", () => hot(false));
    listen("focus", () => hot(true));
    listen("blur", () => hot(false));
    if (!external) listen("click", (e) => navigate(e as MouseEvent, href));
  }

  const close = map.find<Button>("closeButton");
  if (close) close.onClick = () => go("/");
  return () => {
    offs.forEach((f) => f());
    setTip(null);
  };
}

export default function MapScene({ places }: { places: Required<Pick<Place, "clip" | "to" | "label">>[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<Tip | null>(null);
  const setup = useCallback((ctx: SceneContext) => build(ctx, places, box.current, setTip), [places]);
  return (
    <div ref={box} className="pg-game relative mx-auto aspect-[760/480] w-full">
      <FlashStage
        movies={["/penguin/map.json"]}
        setup={setup}
        viewBox={`0 0 ${W} ${H}`}
        label="Map of the island"
        className="absolute inset-0"
        svgClassName="absolute inset-0 h-full w-full"
        fallback={<Image src="/penguin/map.webp" alt="" fill unoptimized priority sizes="960px" />}
      />
      {tip && (
        <div
          role="tooltip"
          className="pg-hint pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap"
          style={{ left: `${tip.x}%`, top: `calc(${tip.y}% - 4px)`, fontFamily: burbank.style.fontFamily }}
        >
          {tip.label}
        </div>
      )}
      {/* the white outline around a place that is pointed at */}
      <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
        <filter id="pg-place-outline" x="-20%" y="-20%" width="140%" height="140%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="2.5" result="grow" />
          <feFlood floodColor="#fff" />
          <feComposite in2="grow" operator="in" result="edge" />
          <feMerge>
            <feMergeNode in="edge" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </svg>
    </div>
  );
}
