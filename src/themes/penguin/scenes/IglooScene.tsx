"use client";

import Image from "next/image";
import { useCallback, useRef, useState } from "react";
import FlashStage, { type SceneContext } from "../flash/FlashStage";
import { Clip, type Button, type DisplayObject } from "../flash/player";
import { burbank } from "../fonts";
import { go, hrefFor } from "../nav";
import { FURNITURE, ROOM, type FurnitureContext, type FurnitureKind } from "./furniture";

// The igloo: the snowy backyard igloo (assets/swf/igloo/snowy_backyard.swf, without the game's invisible walk
// areas) in front of the igloo backdrop (background.swf: day, or night in the evening), with the furniture
// from furniture.ts on the floor. The door goes back to the map.

const W = 760;
const H = 480;
const BACKDROP = "/penguin/igloo-background.json";
const IGLOO = "/penguin/igloo.json";
/** The open floor in the backyard, where furniture can be moved around. */
const FLOOR = { left: 140, top: 330, right: 640, bottom: 445 };

const KINDS: Record<string, FurnitureKind> = FURNITURE;
const MOVIES = [...new Set([BACKDROP, IGLOO, ...ROOM.map((p) => KINDS[p.kind].movie)])];

type Tip = { label: string; x: number; y: number };

function build({ stage, movies, reducedMotion }: SceneContext, box: HTMLElement | null, setTip: (t: Tip | null) => void) {
  const movie = (url: string) => movies[MOVIES.indexOf(url)];
  const offs: (() => void)[] = [];
  const hint = (item: DisplayObject, text: string | null) => {
    if (!text || !box) return setTip(null);
    const r = item.el.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    setTip({ label: text, x: ((r.left + r.width / 2 - b.left) / b.width) * 100, y: ((r.top - b.top) / b.height) * 100 });
  };
  const hover = (item: DisplayObject, text: string) => {
    offs.push(item.on("pointerenter", () => hint(item, text)), item.on("pointerleave", () => hint(item, null)));
  };

  const backdrop = stage.root.addChild(stage.createRoot(movie(BACKDROP)));
  const hour = new Date().getHours();
  backdrop.gotoAndStop(hour >= 19 || hour < 7 ? 2 : 1);

  const igloo = stage.root.addChild(stage.createRoot(movie(IGLOO)));
  const door = igloo.find<Button>("background_mc.door_mc");
  if (door) {
    door.onClick = () => go(hrefFor("map"));
    hover(door, "Back to the map");
  }

  const room = stage.root.addChild(stage.group());
  const ctx: FurnitureContext = { stage, reducedMotion, floor: FLOOR, hint };
  for (const p of [...ROOM].sort((a, b) => a.y - b.y)) {
    const kind = KINDS[p.kind];
    const m = movie(kind.movie);
    const item = room.addChild(kind.symbol ? stage.create(m, kind.symbol) : stage.createRoot(m));
    item.setMatrix([p.flip ? -1 : 1, 0, 0, 1, p.x, p.y]);
    if (p.frame && item instanceof Clip) item.gotoAndStop(p.frame);
    if (kind.label) hover(item, kind.label);
    const off = kind.setup?.(item, ctx);
    if (off) offs.push(off);
  }
  return () => {
    offs.forEach((f) => f());
    setTip(null);
  };
}

export default function IglooScene() {
  const box = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<Tip | null>(null);
  const setup = useCallback((ctx: SceneContext) => build(ctx, box.current, setTip), []);
  return (
    <div ref={box} className="pg-game relative mx-auto aspect-[760/480] w-full overflow-hidden">
      <FlashStage
        movies={MOVIES}
        setup={setup}
        viewBox={`0 0 ${W} ${H}`}
        className="absolute inset-0"
        svgClassName="absolute inset-0 h-full w-full"
        fallback={<Image src="/penguin/igloo.webp" alt="" fill unoptimized priority sizes="960px" />}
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
    </div>
  );
}
