import { easeOutQuart, tween, type Clip, type DisplayObject, type Stage } from "../flash/player";

// The igloo's furniture. A piece of furniture is a symbol from a converted movie (add the SWF to
// scripts/swf/movies.json, with the symbol under "symbols", and run `node scripts/swf/convert.mjs`), placed in
// ROOM. Its `setup` makes it do things: listen to the pointer, play its frames, move. Pieces are drawn back to
// front by their y, so things lower on the floor stand in front.

export interface FurnitureContext {
  stage: Stage;
  /** The visitor prefers reduced motion: the stage isn't ticking, so animate by jumping to frames. */
  reducedMotion: boolean;
  /** The part of the floor things can be moved around on, in stage pixels. */
  floor: { left: number; top: number; right: number; bottom: number };
  /** Show the hover hint over an item, or hide it. */
  hint: (item: DisplayObject, text: string | null) => void;
}

export interface FurnitureKind {
  /** A converted movie in public/penguin/. */
  movie: string;
  /** Its library symbol (class or export name); omit for the movie's main timeline. */
  symbol?: string;
  /** The hover hint. */
  label?: string;
  /** Wire up what it does. May return a cleanup function. */
  setup?: (item: DisplayObject, ctx: FurnitureContext) => void | (() => void);
}

export interface Placed {
  kind: keyof typeof FURNITURE;
  x: number;
  y: number;
  /** Mirror it left to right. */
  flip?: boolean;
  /** Show this frame of it (and stop there). */
  frame?: number;
}

/** A ball: kick it (click) and it rolls somewhere else on the floor. */
function kickable(item: DisplayObject, ctx: FurnitureContext) {
  const ball = item as Clip;
  const art = ball.find("art");
  let rolling: (() => void)[] = [];
  ball.el.style.cursor = "pointer";
  return ball.on("click", () => {
    rolling.forEach((f) => f());
    const { left, top, right, bottom } = ctx.floor;
    const x = left + Math.random() * (right - left);
    const y = top + Math.random() * (bottom - top);
    if (ctx.reducedMotion) {
      ball.x = x;
      ball.y = y;
      return;
    }
    const spin = (x - ball.x) * 2;
    rolling = [tween(ball, { x, y }, 0.9, easeOutQuart), ...(art ? [tween(art, { rotation: art.rotation + spin }, 0.9, easeOutQuart)] : [])];
  });
}

export const FURNITURE = {
  ball: { movie: "/penguin/igloo.json", symbol: "ball", /*label: "Kick it!",*/ setup: kickable },
} satisfies Record<string, FurnitureKind>;

/** What is in the igloo, and where (stage pixels; the igloo is 760 x 480). */
export const ROOM: Placed[] = [{ kind: "ball", x: 560, y: 390 }];
