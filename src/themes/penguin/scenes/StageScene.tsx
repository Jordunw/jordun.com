"use client";

import Image from "next/image";
import { useCallback } from "react";
import FlashStage, { type SceneContext } from "../flash/FlashStage";
import { Clip, measure, Shape, wrapLine } from "../flash/player";
import { CAST, COLORS, FACING, SCENES, SLOTS, TIMING, type Actor, type Line } from "./play";

// The stage: the Fairy Fables stage room (assets/swf/locations/fairyfables_stage.swf) with the cast of play.ts
// standing on it, dressed up. Penguins are the game's own (assets/swf/penguin/penguin_ingame.swf), colored the
// way the game colored them, with their clothing items laid over them slot by slot. The pairs act their scenes
// in turn, a speech bubble at a time, so only one conversation is ever going.

const W = 760;
const H = 480;
const ROOM = "/penguin/stage.json";
const PENGUIN = "/penguin/penguin.json";
const item = (name: string) => `/penguin/clothes/${name}.json`;

const ACTORS: [string, Actor][] = Object.entries(CAST);
const MOVIES = [...new Set([ROOM, PENGUIN, ...ACTORS.flatMap(([, a]) => Object.values(a.wearing ?? {}).map(item))])];

const SVG_NS = "http://www.w3.org/2000/svg";
/** How far above a penguin's feet its bubble's point goes, and below them its name. */
const HEAD = 52;
const FOOT = 14;
/** Names and speech bubbles, like the game's: Arial; bubbles at most this wide, with a margin from the room's edges. */
const FAMILY = "Arial, Helvetica, sans-serif";
const FONT_SIZE = 11;
const FONT = `${FONT_SIZE}px ${FAMILY}`;
const BUBBLE_W = 140;
const EDGE = 6;

const svg = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>) => {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
};

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** The penguin's name under its feet, black on the floor like a player's. */
function nameTag(text: string) {
  const t = svg("text", { y: FOOT, "text-anchor": "middle", "font-family": FAMILY, "font-size": FONT_SIZE, fill: "#000" });
  t.textContent = text;
  return t;
}

/** A speech bubble with its point at (0, 0), kept inside the room for a penguin standing at `x`. */
function bubble(text: string, x: number) {
  const pad = 5;
  const lineH = FONT_SIZE + 2;
  const lines = wrapLine(text, BUBBLE_W - 2 * pad, FONT);
  const width = Math.ceil(Math.max(...lines.map((l) => measure(l, FONT)))) + 2 * pad;
  const height = lines.length * lineH + 2 * pad - 1;
  const tip = 8;
  // slide the box (not the point) back inside the room
  const left = Math.min(Math.max(-width / 2, EDGE - x), W - EDGE - x - width);
  const top = -tip - height;
  const r = 6;
  const right = left + width;
  const bottom = -tip;
  const g = svg("g", { "pointer-events": "none" });
  const px = Math.min(Math.max(0, left + r + 6), right - r - 6);
  g.appendChild(
    svg("path", {
      d:
        `M${left + r} ${top} H${right - r} Q${right} ${top} ${right} ${top + r} V${bottom - r} Q${right} ${bottom} ${right - r} ${bottom} ` +
        `H${px + 5} L${px} 0 L${px - 5} ${bottom} H${left + r} Q${left} ${bottom} ${left} ${bottom - r} V${top + r} Q${left} ${top} ${left + r} ${top} Z`,
      fill: "#fff",
      stroke: "#000",
      "stroke-width": 1,
      "stroke-linejoin": "round",
    }),
  );
  const t = svg("text", { "text-anchor": "middle", "font-family": FAMILY, "font-size": FONT_SIZE, fill: "#000" });
  lines.forEach((l, i) => {
    const s = svg("tspan", { x: (left + right) / 2, y: top + pad + FONT_SIZE - 1 + i * lineH });
    s.textContent = l;
    t.appendChild(s);
  });
  g.appendChild(t);
  return g;
}

/** A line's time on screen, in seconds. */
const lineSeconds = (l: Line) => l.seconds ?? TIMING.line + TIMING.perLetter * l.text.length;

/** Every clip in `clip`, and itself. */
function* clips(clip: Clip): Generator<Clip> {
  yield clip;
  for (const k of clip.children()) if (k instanceof Clip) yield* clips(k);
}

function build({ stage, movies }: SceneContext) {
  const movie = (url: string) => movies[MOVIES.indexOf(url)];
  const room = stage.root.addChild(stage.createRoot(movie(ROOM)));
  // the signs come in the game's four languages, one per frame; the game picked the player's
  for (const c of clips(room)) if (c.def.l?.english) c.gotoAndStop("english");

  // the cast, back to front, over the whole room (the game drew penguins over everything in it)
  const cast = stage.root.addChild(stage.group());
  const at = new Map<string, { x: number; y: number }>();
  for (const [id, a] of [...ACTORS].sort(([, p], [, q]) => p.y - q.y)) {
    const frame = FACING[a.facing];
    const p = cast.addChild(stage.group());
    p.name = id;
    p.setMatrix([1, 0, 0, 1, a.x, a.y]);
    const penguin = p.addChild(stage.createRoot(movie(PENGUIN)));
    penguin.gotoAndStop(frame);
    // the game colored a penguin by setting its body clip's color outright (setRGB)
    const body = penguin.find("body");
    const [r, g, b] = rgb(COLORS[a.color as keyof typeof COLORS] ?? a.color);
    if (body) body.colorTransform = [0, 0, 0, 1, r, g, b, 0];
    for (const slot of SLOTS) {
      const name = a.wearing?.[slot];
      if (!name) continue;
      const clothes = p.addChild(stage.createRoot(movie(item(name))));
      clothes.name = `${slot}_mc`;
      clothes.gotoAndStop(frame);
    }
    p.addChild(new Shape(stage, nameTag(a.name)));
    at.set(id, { x: a.x, y: a.y });
  }

  // the play: each pair's scene in turn, a line at a time, round and round
  const talk = stage.root.addChild(stage.group());
  const scenes = SCENES.map((lines) => lines.filter((l) => at.has(l.by))).filter((lines) => lines.length);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let shown: SVGGElement | null = null;
  const hush = () => {
    shown?.remove();
    shown = null;
  };
  const say = (l: Line) => {
    const { x, y } = at.get(l.by)!;
    shown = bubble(l.text, x);
    shown.setAttribute("transform", `translate(${x} ${y - HEAD})`);
    shown.dataset.by = l.by;
    talk.el.appendChild(shown);
  };
  const act = (scene: number, line: number) => {
    const lines = scenes[scene];
    say(lines[line]);
    timer = setTimeout(() => {
      hush();
      const last = line === lines.length - 1;
      timer = setTimeout(
        () => act(last ? (scene + 1) % scenes.length : scene, last ? 0 : line + 1),
        (last ? TIMING.betweenScenes : TIMING.betweenLines) * 1000,
      );
    }, lineSeconds(lines[line]) * 1000);
  };
  if (scenes.length) timer = setTimeout(() => act(0, 0), TIMING.start * 1000);

  return () => {
    clearTimeout(timer);
    hush();
  };
}

export default function StageScene() {
  const setup = useCallback((ctx: SceneContext) => build(ctx), []);
  return (
    <div className="pg-game relative mx-auto aspect-[760/480] w-full overflow-hidden">
      <FlashStage
        movies={MOVIES}
        setup={setup}
        viewBox={`0 0 ${W} ${H}`}
        className="absolute inset-0"
        svgClassName="absolute inset-0 h-full w-full"
        fallback={<Image src="/penguin/stage.webp" alt="" fill unoptimized priority sizes="960px" />}
      />
    </div>
  );
}
