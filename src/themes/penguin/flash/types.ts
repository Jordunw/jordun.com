// The movie format written by scripts/swf/convert.mjs: one JSON file per Flash movie.

/** SVG matrix order: x' = a x + c y + tx, y' = b x + d y + ty. */
export type Matrix = [a: number, b: number, c: number, d: number, tx: number, ty: number];
/** Flash color transform: multipliers (fractions) then offsets (0-255) for red, green, blue, alpha. */
export type ColorTransform = [number, number, number, number, number, number, number, number];
export type RGBA = [number, number, number, number];

export type Filter =
  | { type: "glow"; color: RGBA; blurX: number; blurY: number; strength: number; inner: boolean; knockout: boolean; passes: number }
  | { type: "shadow"; color: RGBA; blurX: number; blurY: number; angle: number; distance: number; strength: number; inner: boolean; knockout: boolean; passes: number }
  | { type: "blur"; blurX: number; blurY: number; passes: number }
  | { type: "matrix"; m: number[] }
  | { type: "unsupported"; id: number };

/** A character placed on a timeline frame. `s` identifies the instance: same `s`, same live object. */
export interface Placement {
  d: number; // depth
  s: number;
  c: number; // character id
  m?: Matrix;
  x?: ColorTransform;
  r?: number; // morph ratio, 0-1
  n?: string; // instance name
  k?: number; // mask: clips the depths above it up to this one
  f?: Filter[];
  b?: number; // blend mode
  v?: 0; // hidden
}

export type Action = ["stop"] | ["play"] | ["gotoAndStop" | "gotoAndPlay", number | string] | ["call", string];

export interface SpriteDef {
  t: "sprite";
  n: number; // frame count
  p: Placement[];
  f: number[][]; // per frame, the placements on it (indexes into p), by depth
  l?: Record<string, number>; // label -> frame (1-based)
  a?: Record<string, Action[]>; // frame (1-based) -> timeline actions
}
export interface ShapeDef {
  t: "shape";
  svg: string; // markup in the shape's own coordinates; "§" stands for the movie's id prefix
}
export interface MorphDef {
  t: "morph";
  paths: { a: Record<string, string>; m: Record<string, string[]> }[]; // fixed attributes; [start, end] values
}
export interface TextDef {
  t: "text";
  b: [number, number, number, number]; // bounds: xmin ymin xmax ymax
  font?: string;
  bold?: 1;
  italic?: 1;
  asc?: number; // font ascent / descent as a fraction of the size
  desc?: number;
  size?: number;
  color?: string;
  alpha?: number;
  align?: "left" | "right" | "center" | "justify";
  ml?: number;
  mr?: number;
  lead?: number;
  wrap?: 1;
  multi?: 1;
  auto?: 1;
  text?: string;
  html?: 1;
}
export type ButtonRecord = Omit<Placement, "s" | "n" | "k" | "r" | "v">;
export interface ButtonDef {
  t: "button";
  up: ButtonRecord[];
  over: ButtonRecord[];
  down: ButtonRecord[];
  hit: ButtonRecord[];
}
export type CharDef = SpriteDef | ShapeDef | MorphDef | TextDef | ButtonDef;

export interface Movie {
  v: 1;
  fps: number;
  stage: [number, number, number, number];
  chars: Record<string, CharDef>;
  symbols: Record<string, number>; // library symbols by class or export name
  root?: SpriteDef;
}
