// A small player for the movies scripts/swf/convert.mjs writes: Flash's display list and timelines, drawn as SVG.
//
// It follows Flash's rules where they matter here: every clip has its own playhead and plays (looping) unless
// a script stops it; a clip created on a frame shows frame 1 and starts moving on the next tick; an instance
// lives on across frames for as long as the timeline keeps the same placement; a mask clips the depths above
// it; once a script moves an object, the timeline stops moving it. What the original movies' code did beyond
// stop() / play() / gotoAndX() is reimplemented per scene, in plain TypeScript, against this API.
import type { ButtonDef, ButtonRecord, CharDef, ColorTransform, Filter, Matrix, Movie, MorphDef, Placement, SpriteDef, TextDef } from "./types";

const NS = "http://www.w3.org/2000/svg";
const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];
let stages = 0;

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}

const fmt = (v: number) => String(Math.round(v * 10000) / 10000);

// ------------------------------------------------------------------------------------------------ display objects

export abstract class DisplayObject {
  parent: Clip | null = null;
  depth = 0;
  /** Timeline instance id (0 when a script created it). */
  serial = 0;
  char = -1;
  /** Masks the depths above it up to this one. */
  clipDepth = 0;
  /** Set once a script moves the object; the timeline then leaves its transform alone. */
  scripted = false;
  /** An element the object is wrapped in (a link, say); it takes the object's place in the parent. */
  wrapper: SVGElement | null = null;
  private m: Matrix = IDENTITY;
  private cx?: ColorTransform;
  private scriptedCx?: ColorTransform;
  private filters?: Filter[];
  private blend?: number;
  private _alpha = 1;
  private _visible = true;
  private timelineVisible = true;
  private shown = { transform: "", opacity: "", filter: "", display: "" };
  private _name = "";

  constructor(
    readonly stage: Stage,
    readonly el: SVGGraphicsElement,
  ) {}

  /** The instance name; also set as the element's data-name, for finding things in devtools and tests. */
  get name() {
    return this._name;
  }
  set name(v: string) {
    this._name = v;
    if (v) this.el.dataset.name = v;
    else delete this.el.dataset.name;
  }

  /** The node that sits in the parent: the wrapper if there is one. */
  get node(): SVGElement {
    return this.wrapper ?? this.el;
  }

  /** Wrap the object in `w` (an <a>, say), in place. */
  wrap(w: SVGElement) {
    const old = this.node;
    old.parentNode?.replaceChild(w, old);
    w.appendChild(this.el);
    this.wrapper = w;
  }

  /** Apply a timeline placement. */
  place(p: Placement | ButtonRecord) {
    if (!this.scripted) this.m = p.m ?? IDENTITY;
    this.cx = p.x;
    this.filters = p.f;
    this.blend = p.b;
    this.timelineVisible = !("v" in p && p.v === 0);
    if ("k" in p) this.clipDepth = p.k ?? 0;
    this.render();
  }

  /** Children that get ticked along with this object. */
  tickChildren(): DisplayObject[] {
    return [];
  }

  get x() {
    return this.m[4];
  }
  set x(v: number) {
    this.setMatrix([this.m[0], this.m[1], this.m[2], this.m[3], v, this.m[5]]);
  }
  get y() {
    return this.m[5];
  }
  set y(v: number) {
    this.setMatrix([this.m[0], this.m[1], this.m[2], this.m[3], this.m[4], v]);
  }
  get scaleX() {
    return Math.hypot(this.m[0], this.m[1]);
  }
  set scaleX(v: number) {
    const s = this.scaleX || 1;
    const [a, b, c, d, tx, ty] = this.m;
    this.setMatrix([(a * v) / s, (b * v) / s, c, d, tx, ty]);
  }
  get scaleY() {
    return Math.hypot(this.m[2], this.m[3]);
  }
  set scaleY(v: number) {
    const s = this.scaleY || 1;
    const [a, b, c, d, tx, ty] = this.m;
    this.setMatrix([a, b, (c * v) / s, (d * v) / s, tx, ty]);
  }
  /** Degrees. */
  get rotation() {
    return (Math.atan2(this.m[1], this.m[0]) * 180) / Math.PI;
  }
  set rotation(deg: number) {
    const r = (deg * Math.PI) / 180;
    const [sx, sy] = [this.scaleX, this.scaleY];
    this.setMatrix([sx * Math.cos(r), sx * Math.sin(r), -sy * Math.sin(r), sy * Math.cos(r), this.m[4], this.m[5]]);
  }
  get alpha() {
    return this._alpha;
  }
  set alpha(v: number) {
    this._alpha = v;
    this.render();
  }
  get visible() {
    return this._visible;
  }
  set visible(v: boolean) {
    this._visible = v;
    this.render();
  }
  get matrix(): Matrix {
    return this.m;
  }
  setMatrix(m: Matrix) {
    this.scripted = true;
    this.m = m;
    this.render();
  }
  /** A color transform set by script, in place of the timeline's (undefined gives the timeline's back). */
  get colorTransform(): ColorTransform | undefined {
    return this.scriptedCx ?? this.cx;
  }
  set colorTransform(cx: ColorTransform | undefined) {
    this.scriptedCx = cx;
    this.render();
  }

  /** Listen for a DOM event on the object; returns the unsubscribe function. */
  on<K extends keyof SVGElementEventMap>(type: K, fn: (e: SVGElementEventMap[K]) => void) {
    this.el.addEventListener(type, fn);
    return () => this.el.removeEventListener(type, fn);
  }

  /** Bounds in the coordinates of the stage's <svg>. */
  bounds(): DOMRect {
    return this.el.getBoundingClientRect();
  }

  protected render() {
    const [a, b, c, d, tx, ty] = this.m;
    const transform = a === 1 && b === 0 && c === 0 && d === 1 && tx === 0 && ty === 0 ? "" : `matrix(${fmt(a)} ${fmt(b)} ${fmt(c)} ${fmt(d)} ${fmt(tx)} ${fmt(ty)})`;
    const cx = this.scriptedCx ?? this.cx;
    const colorOnly = cx && (cx[0] !== 1 || cx[1] !== 1 || cx[2] !== 1 || cx[4] || cx[5] || cx[6]);
    let opacity = this._alpha;
    if (cx && !colorOnly) opacity *= Math.max(0, Math.min(1, cx[3] + cx[7] / 255));
    const filter = colorOnly || this.filters?.length ? this.stage.filterFor(colorOnly ? cx : undefined, this.filters) : "";
    const display = this._visible && this.timelineVisible ? "" : "none";
    const op = opacity >= 1 ? "" : fmt(Math.max(0, opacity));
    this.set("transform", transform);
    this.set("opacity", op);
    this.set("filter", filter);
    this.set("display", display);
    const blend = this.blend ? BLEND[this.blend] ?? "" : "";
    if (this.el.style.mixBlendMode !== blend) this.el.style.mixBlendMode = blend;
  }

  private set(attr: keyof DisplayObject["shown"], v: string) {
    if (this.shown[attr] === v) return;
    this.shown[attr] = v;
    if (v) this.el.setAttribute(attr, v);
    else this.el.removeAttribute(attr);
  }

  /** Called when the object leaves the display list. */
  dispose() {}
}

const BLEND: Record<number, string> = { 3: "multiply", 4: "screen", 5: "lighten", 6: "darken", 7: "difference", 8: "plus-lighter", 13: "overlay", 14: "hard-light" };

export class Shape extends DisplayObject {}

export class MorphShape extends DisplayObject {
  private ratio = -1;
  private paths: { el: SVGPathElement; m: Record<string, string[]> }[];

  constructor(stage: Stage, def: MorphDef) {
    super(stage, svgEl("g"));
    this.paths = def.paths.map((p) => {
      const el = svgEl("path", p.a);
      this.el.appendChild(el);
      return { el, m: p.m };
    });
  }

  override place(p: Placement) {
    super.place(p);
    this.setRatio(p.r ?? 0);
  }

  setRatio(r: number) {
    if (r === this.ratio) return;
    this.ratio = r;
    for (const p of this.paths) for (const [attr, [a, b]] of Object.entries(p.m)) p.el.setAttribute(attr, mix(a, b ?? a, r));
  }
}

const NUM = /-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g;
/** Interpolate two attribute values: numbers, #rrggbb colors, or path data with the same commands. */
function mix(a: string, b: string, t: number): string {
  if (t <= 0 || a === b) return a;
  if (t >= 1) return b;
  if (a[0] === "#" && b[0] === "#") {
    const ca = parseInt(a.slice(1), 16);
    const cb = parseInt(b.slice(1), 16);
    const ch = (s: number) => Math.round(((ca >> s) & 255) + (((cb >> s) & 255) - ((ca >> s) & 255)) * t);
    return "#" + ((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, "0");
  }
  const nb = b.match(NUM) ?? [];
  let i = 0;
  const out = a.replace(NUM, (s) => {
    const v = Number(s);
    const w = Number(nb[i++]);
    return Number.isNaN(w) ? s : fmt(v + (w - v) * t);
  });
  return i === nb.length ? out : t < 0.5 ? a : b;
}

let measureCtx: CanvasRenderingContext2D | null = null;
/** The width of `text` in a CSS `font`. */
export function measure(text: string, font: string) {
  measureCtx ??= document.createElement("canvas").getContext("2d");
  if (!measureCtx) return text.length * 7;
  measureCtx.font = font;
  return measureCtx.measureText(text).width;
}

/** Break `text` into lines no wider than `width` in a CSS `font`. */
export function wrapLine(text: string, width: number, font: string): string[] {
  const words = text.split(/ +/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (!line || measure(next, font) <= width) {
      line = next;
      continue;
    }
    lines.push(line);
    line = w;
  }
  lines.push(line);
  return lines;
}

/** A Flash text field, drawn with an SVG <text>. Set `text` to change it. */
export class TextField extends DisplayObject {
  /** Height of the laid-out field, like Flash's TextField.height after autoSize. */
  height = 0;
  private _text = "";
  private textEl = svgEl("text");

  constructor(
    stage: Stage,
    readonly def: TextDef,
  ) {
    super(stage, svgEl("g"));
    this.el.appendChild(this.textEl);
    this.textEl.style.whiteSpace = "pre";
    this.text = (def.text ?? "").replace(/<[^>]*>/g, "").trim();
  }

  get text() {
    return this._text;
  }
  set text(v: string) {
    this._text = v;
    this.layout();
  }

  private layout() {
    const d = this.def;
    const size = d.size ?? 12;
    const asc = (d.asc ?? 0.8) * size;
    const lineH = asc + (d.desc ?? 0.2) * size + (d.lead ?? 0);
    const family = this.stage.fontFamily(d.font);
    const font = `${d.italic ? "italic " : ""}${d.bold ? "bold " : ""}${size}px ${family}`;
    const [x0, y0, x1] = d.b;
    const left = x0 + 2 + (d.ml ?? 0);
    const right = x1 - 2 - (d.mr ?? 0);
    const paras = this._text ? this._text.split(/\r\n|\r|\n/) : [];
    const lines = d.wrap ? paras.flatMap((p) => wrapLine(p, right - left, font)) : paras;
    const anchor = d.align === "center" ? "middle" : d.align === "right" ? "end" : "start";
    const x = anchor === "middle" ? (left + right) / 2 : anchor === "end" ? right : left;
    const t = this.textEl;
    t.setAttribute("font-family", family);
    t.setAttribute("font-size", String(size));
    if (d.bold) t.setAttribute("font-weight", "bold");
    if (d.italic) t.setAttribute("font-style", "italic");
    t.setAttribute("fill", d.color ?? "#000");
    if (d.alpha !== undefined) t.setAttribute("fill-opacity", String(d.alpha));
    t.setAttribute("text-anchor", anchor);
    t.replaceChildren(
      ...lines.map((line, i) => {
        const s = svgEl("tspan", { x, y: fmt(y0 + 2 + asc + i * lineH) });
        s.textContent = line;
        return s;
      }),
    );
    this.height = lines.length * lineH + 4;
  }
}

/** A Flash button: up / over / down states, switched by the pointer. Set `onClick` to make it clickable. */
export class Button extends DisplayObject {
  private states: Record<"up" | "over" | "down", { objs: DisplayObject[]; layer: SVGGElement }>;
  private current: DisplayObject[] = [];
  private click: (() => void) | null = null;

  constructor(stage: Stage, movie: LoadedMovie, def: ButtonDef) {
    super(stage, svgEl("g"));
    const build = (recs: ButtonRecord[]) =>
      recs.map((r) => {
        const o = stage.instantiate(movie, r.c);
        o.depth = r.d;
        o.place(r);
        return o;
      });
    // one layer per state, shown and hidden rather than swapped, so the element under the pointer stays put
    // between pointerdown and pointerup (moving it would cancel the click)
    const layer = (recs: ButtonRecord[]) => {
      const objs = build(recs);
      const g = svgEl("g", { display: "none" });
      g.append(...objs.map((o) => o.node));
      this.el.appendChild(g);
      return { objs, layer: g };
    };
    this.states = { up: layer(def.up), over: layer(def.over.length ? def.over : def.up), down: layer(def.down.length ? def.down : def.over) };
    const hit = svgEl("g", { opacity: 0 });
    hit.append(...build(def.hit).map((o) => o.node));
    this.el.appendChild(hit);
    this.show("up");
    this.on("pointerenter", () => this.show("over"));
    this.on("pointerleave", () => this.show("up"));
    this.on("pointerdown", () => this.show("down"));
    this.on("pointerup", () => this.show("over"));
    this.on("click", () => this.click?.());
  }

  get onClick() {
    return this.click;
  }
  set onClick(fn: (() => void) | null) {
    this.click = fn;
    this.el.style.cursor = fn ? "pointer" : "";
  }

  show(state: "up" | "over" | "down") {
    for (const [name, s] of Object.entries(this.states)) s.layer.setAttribute("display", name === state ? "inline" : "none");
    this.current = this.states[state].objs;
  }

  override tickChildren() {
    return this.current;
  }
}

type FrameScript = () => void;

/** A movie clip: a timeline with its own playhead. */
export class Clip extends DisplayObject {
  currentFrame = 0;
  playing = true;
  /** Created this tick: shows its first frame and starts moving on the next one. */
  born = true;
  private timelineKids = new Map<number, DisplayObject>();
  private scriptKids: DisplayObject[] = [];
  private scripts = new Map<number, FrameScript>();
  private masks = new Map<DisplayObject, { mask: SVGMaskElement; group: SVGGElement }>();
  private seeking = 0;

  constructor(
    stage: Stage,
    readonly movie: LoadedMovie | null,
    readonly def: SpriteDef,
  ) {
    super(stage, svgEl("g"));
    this.seek(1);
  }

  get totalFrames() {
    return this.def.n;
  }

  /** The child with this instance name, or a descendant by dotted path ("lighthouse.secretAgentPenguin"). */
  find<T extends DisplayObject = Clip>(path: string): T | undefined {
    const [first, ...rest] = path.split(".");
    const o = this.children().find((k) => k.name === first);
    if (!rest.length) return o as T | undefined;
    return o instanceof Clip ? o.find<T>(rest.join(".")) : undefined;
  }

  /** Like find(), but throws if the object is missing: the movie is not the one the code was written for. */
  get<T extends DisplayObject = Clip>(path: string): T {
    const o = this.find<T>(path);
    if (!o) throw new Error(`no ${path} in clip ${this.char}`);
    return o;
  }

  children(): DisplayObject[] {
    return [...this.timelineKids.values(), ...this.scriptKids].sort((a, b) => a.depth - b.depth);
  }

  override tickChildren() {
    return this.children();
  }

  play() {
    this.playing = true;
  }
  stop() {
    this.playing = false;
  }
  gotoAndStop(frame: number | string) {
    this.playing = false;
    this.seek(this.frameOf(frame));
  }
  gotoAndPlay(frame: number | string) {
    this.playing = true;
    this.seek(this.frameOf(frame));
  }
  nextFrame() {
    this.gotoAndStop(Math.min(this.def.n, this.currentFrame + 1));
  }
  prevFrame() {
    this.gotoAndStop(Math.max(1, this.currentFrame - 1));
  }

  /** Run `fn` whenever the playhead enters `frame` (1-based), in place of the frame's timeline actions. */
  addFrameScript(frame: number, fn: FrameScript) {
    this.scripts.set(frame, fn);
  }

  /** Add an object to the clip: above everything, or below everything with `{ bottom: true }`. */
  addChild<T extends DisplayObject>(o: T, opts: { bottom?: boolean } = {}): T {
    o.parent?.removeChild(o);
    const all = this.children();
    const edge = opts.bottom ? (all[0]?.depth ?? 0) - 1 : (all.at(-1)?.depth ?? 0) + 1;
    o.depth = edge + (opts.bottom ? -0.001 : 0.001) * Math.random();
    o.serial = 0;
    o.parent = this;
    this.scriptKids.push(o);
    this.layout();
    return o;
  }

  removeChild(o: DisplayObject) {
    const i = this.scriptKids.indexOf(o);
    if (i >= 0) this.scriptKids.splice(i, 1);
    else if (this.timelineKids.get(o.depth) === o) this.timelineKids.delete(o.depth);
    else return;
    o.parent = null;
    o.node.remove();
    this.masks.delete(o);
    o.dispose();
    this.layout();
  }

  /** Tick: move the playhead one frame if playing. */
  advance() {
    if (this.born) {
      this.born = false;
      return;
    }
    if (this.playing && this.def.n > 1) this.seek((this.currentFrame % this.def.n) + 1);
  }

  private frameOf(f: number | string) {
    const n = typeof f === "number" ? f : (this.def.l?.[f] ?? 1);
    return Math.max(1, Math.min(this.def.n, Math.round(n)));
  }

  private seek(frame: number) {
    if (this.seeking > 16) return; // a script that keeps jumping
    this.seeking++;
    try {
      this.currentFrame = frame;
      this.build(frame);
      this.runScript(frame);
    } finally {
      this.seeking--;
    }
  }

  /** Make the display list match the frame's placements. */
  private build(frame: number) {
    const ids = this.def.f[frame - 1] ?? [];
    let changed = false;
    const keep = new Set<number>();
    for (const i of ids) {
      const p = this.def.p[i];
      keep.add(p.d);
      let o = this.timelineKids.get(p.d);
      if (o && (o.serial !== p.s || o.char !== p.c)) {
        this.drop(o);
        o = undefined;
      }
      if (!o) {
        if (!this.movie) continue;
        o = this.stage.instantiate(this.movie, p.c);
        o.depth = p.d;
        o.serial = p.s;
        o.name = p.n ?? "";
        o.parent = this;
        this.timelineKids.set(p.d, o);
        changed = true;
      }
      o.place(p);
    }
    for (const [d, o] of this.timelineKids) {
      if (!keep.has(d)) {
        this.drop(o);
        changed = true;
      }
    }
    if (changed) this.layout();
  }

  private drop(o: DisplayObject) {
    this.timelineKids.delete(o.depth);
    o.parent = null;
    o.node.remove();
    this.masks.delete(o);
    o.dispose();
  }

  private runScript(frame: number) {
    const s = this.scripts.get(frame);
    if (s) return s();
    for (const a of this.def.a?.[frame] ?? []) {
      if (a[0] === "stop") this.stop();
      else if (a[0] === "play") this.play();
      else if (a[0] === "gotoAndStop") return this.gotoAndStop(a[1]);
      else if (a[0] === "gotoAndPlay") return this.gotoAndPlay(a[1]);
      else this.stage.onCall?.(this, String(a[1]));
    }
  }

  /** Put the children's nodes in depth order, with masked depths grouped under their mask. */
  private layout() {
    const nodes: SVGElement[] = [];
    let open: { until: number; group: SVGGElement } | null = null;
    for (const k of this.children()) {
      if (open && k.depth > open.until) open = null;
      if (k.clipDepth) {
        let m = this.masks.get(k);
        if (!m) {
          const id = this.stage.uid("mask");
          m = {
            mask: svgEl("mask", { id, maskUnits: "userSpaceOnUse", x: -1e5, y: -1e5, width: 2e5, height: 2e5, style: "mask-type:alpha" }),
            group: svgEl("g", { mask: `url(#${id})` }),
          };
          this.masks.set(k, m);
        }
        if (k.node.parentNode !== m.mask) m.mask.replaceChildren(k.node);
        m.group.replaceChildren();
        nodes.push(m.mask, m.group);
        open = { until: k.clipDepth, group: m.group };
        continue;
      }
      if (open) open.group.appendChild(k.node);
      else nodes.push(k.node);
    }
    this.el.replaceChildren(...nodes);
  }

  override dispose() {
    for (const k of this.children()) k.dispose();
  }
}

// ------------------------------------------------------------------------------------------------ stage

export interface LoadedMovie {
  movie: Movie;
  prefix: string;
  defined: Set<number>;
}

export interface StageOptions {
  /** CSS font-family for each font name the movies use. */
  fonts?: Record<string, string>;
  fps?: number;
}

const EMPTY: SpriteDef = { t: "sprite", n: 1, p: [], f: [[]] };

/** An <svg> that plays movies. Add objects to `root`, then start(). */
export class Stage {
  readonly defs = svgEl("defs");
  readonly root: Clip;
  readonly fps: number;
  /** Called for timeline actions that call a function (AS2 `onAnimationComplete();`). */
  onCall?: (clip: Clip, name: string) => void;
  frame = 0;
  private prefix = `fl${++stages}-`;
  private n = 0;
  private loaded = new Map<Movie, LoadedMovie>();
  private filters = new Map<string, string>();
  private tickers = new Set<(frame: number) => void>();
  private raf = 0;
  private last = 0;
  private acc = 0;

  constructor(
    readonly svg: SVGSVGElement,
    private opts: StageOptions = {},
  ) {
    this.fps = opts.fps ?? 24;
    this.root = new Clip(this, null, EMPTY);
    this.root.born = false;
    svg.replaceChildren(this.defs, this.root.el);
  }

  uid(kind: string) {
    return `${this.prefix}${kind}${++this.n}`;
  }

  fontFamily(name?: string) {
    return (name && this.opts.fonts?.[name]) ?? (name ? `"${name}", sans-serif` : "sans-serif");
  }

  load(movie: Movie): LoadedMovie {
    let l = this.loaded.get(movie);
    if (!l) {
      l = { movie, prefix: this.uid("m") + "-", defined: new Set() };
      this.loaded.set(movie, l);
    }
    return l;
  }

  /** An instance of a library symbol (by class/export name or character id). */
  create<T extends DisplayObject = Clip>(movie: Movie, symbol: string | number): T {
    const l = this.load(movie);
    const id = typeof symbol === "number" ? symbol : movie.symbols[symbol];
    if (id === undefined) throw new Error(`no symbol ${symbol}`);
    return this.instantiate(l, id) as T;
  }

  /** An empty clip, to hold things. */
  group(): Clip {
    const c = new Clip(this, null, EMPTY);
    c.born = false;
    return c;
  }

  /** The movie's main timeline, as a clip. */
  createRoot(movie: Movie): Clip {
    if (!movie.root) throw new Error("movie has no main timeline");
    return new Clip(this, this.load(movie), movie.root);
  }

  instantiate(l: LoadedMovie, id: number): DisplayObject {
    const def: CharDef | undefined = l.movie.chars[id];
    let o: DisplayObject;
    if (!def) o = new Shape(this, svgEl("g"));
    else if (def.t === "shape") o = new Shape(this, svgEl("use", { href: "#" + this.define(l, id, def.svg) }));
    else if (def.t === "sprite") o = new Clip(this, l, def);
    else if (def.t === "morph") o = new MorphShape(this, def);
    else if (def.t === "text") o = new TextField(this, def);
    else o = new Button(this, l, def);
    o.char = id;
    return o;
  }

  private define(l: LoadedMovie, id: number, svg: string) {
    const ref = `${l.prefix}${id}`;
    if (!l.defined.has(id)) {
      l.defined.add(id);
      const g = svgEl("g", { id: ref });
      g.innerHTML = svg.replace(/§/g, l.prefix);
      this.defs.appendChild(g);
    }
    return ref;
  }

  /** A filter for a color transform and/or Flash filters; returns the url() to use. */
  filterFor(cx: ColorTransform | undefined, filters: Filter[] | undefined): string {
    const key = JSON.stringify([cx, filters]);
    let url = this.filters.get(key);
    if (url) return url;
    const id = this.uid("f");
    const f = svgEl("filter", { id, "color-interpolation-filters": "sRGB", x: "-50%", y: "-50%", width: "200%", height: "200%" });
    let input = "SourceGraphic";
    let n = 0;
    const add = (tag: keyof SVGElementTagNameMap, attrs: Record<string, string | number>, kids: SVGElement[] = []) => {
      const e = svgEl(tag, attrs);
      e.append(...kids);
      f.appendChild(e);
      return e;
    };
    if (cx) {
      const [rm, gm, bm, am, ra, ga, ba, aa] = cx;
      add("feColorMatrix", { in: input, type: "matrix", result: (input = `r${n++}`), values: `${rm} 0 0 0 ${ra / 255} 0 ${gm} 0 0 ${ga / 255} 0 0 ${bm} 0 ${ba / 255} 0 0 0 ${am} ${aa / 255}` });
    }
    for (const flt of filters ?? []) {
      const sd = (b: number, passes: number) => Math.sqrt((Math.max(passes, 1) * Math.max(b * b - 1, 0)) / 12);
      if (flt.type === "blur") {
        add("feGaussianBlur", { in: input, stdDeviation: `${sd(flt.blurX, flt.passes)} ${sd(flt.blurY, flt.passes)}`, result: (input = `r${n++}`) });
      } else if (flt.type === "matrix") {
        const m = flt.m.map((v, i) => (i % 5 === 4 ? v / 255 : v));
        add("feColorMatrix", { in: input, type: "matrix", values: m.join(" "), result: (input = `r${n++}`) });
      } else if (flt.type === "glow" || flt.type === "shadow") {
        const [r, g, b, a] = flt.color.map((v) => v / 255);
        const src = input;
        const tint = flt.inner ? `0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} 0 0 0 ${-a} ${a}` : `0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} 0 0 0 ${a} 0`;
        add("feColorMatrix", { in: src, type: "matrix", values: tint, result: `r${n}` });
        add("feGaussianBlur", { in: `r${n}`, stdDeviation: `${sd(flt.blurX, flt.passes)} ${sd(flt.blurY, flt.passes)}`, result: `r${n + 1}` });
        let glow = `r${n + 1}`;
        if (flt.type === "shadow") {
          const rad = (flt.angle * Math.PI) / 180;
          add("feOffset", { in: glow, dx: Math.cos(rad) * flt.distance, dy: Math.sin(rad) * flt.distance, result: `r${n + 2}` });
          glow = `r${n + 2}`;
        }
        add("feComponentTransfer", { in: glow, result: `r${n + 3}` }, [svgEl("feFuncA", { type: "linear", slope: flt.strength })]);
        glow = `r${n + 3}`;
        n += 4;
        input = `r${n++}`;
        if (flt.inner) add("feComposite", { in: glow, in2: src, operator: flt.knockout ? "in" : "atop", result: input });
        else if (flt.knockout) add("feComposite", { in: glow, in2: src, operator: "out", result: input });
        else add("feMerge", { result: input }, [svgEl("feMergeNode", { in: glow }), svgEl("feMergeNode", { in: src })]);
      }
    }
    this.defs.appendChild(f);
    url = `url(#${id})`;
    this.filters.set(key, url);
    return url;
  }

  /** Run `fn` after every tick; returns the unsubscribe function. */
  onFrame(fn: (frame: number) => void) {
    this.tickers.add(fn);
    return () => void this.tickers.delete(fn);
  }

  /** One tick: every playing clip moves a frame, then the onFrame callbacks run. */
  step() {
    this.frame++;
    const walk = (o: DisplayObject) => {
      if (o instanceof Clip) o.advance();
      for (const k of o.tickChildren()) walk(k);
    };
    walk(this.root);
    for (const fn of [...this.tickers]) fn(this.frame);
  }

  get running() {
    return this.raf !== 0;
  }

  start() {
    if (this.raf) return;
    this.last = performance.now();
    this.acc = 0;
    const loop = (t: number) => {
      this.acc += Math.min(t - this.last, 250);
      this.last = t;
      const dt = 1000 / this.fps;
      let steps = 0;
      while (this.acc >= dt && steps < 4) {
        this.step();
        this.acc -= dt;
        steps++;
      }
      if (steps === 4) this.acc = 0;
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  destroy() {
    this.stop();
    this.tickers.clear();
    this.root.dispose();
    this.svg.replaceChildren();
  }
}

// ------------------------------------------------------------------------------------------------ tweens

export type Ease = (t: number) => number;
export const easeOutQuart: Ease = (t) => 1 - (1 - t) ** 4;
export const easeOutBack: Ease = (t) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;
export const linear: Ease = (t) => t;

type Tweenable = "x" | "y" | "scaleX" | "scaleY" | "alpha" | "rotation";

/** Move some of an object's properties to new values over `seconds` (in stage ticks). Returns a cancel function. */
export function tween(o: DisplayObject, to: Partial<Record<Tweenable, number>>, seconds: number, ease: Ease = easeOutQuart, done?: () => void) {
  const from = Object.fromEntries(Object.keys(to).map((k) => [k, o[k as Tweenable]])) as Record<Tweenable, number>;
  const frames = Math.max(1, Math.round(seconds * o.stage.fps));
  let i = 0;
  const off = o.stage.onFrame(() => {
    i++;
    const t = ease(Math.min(1, i / frames));
    for (const [k, v] of Object.entries(to) as [Tweenable, number][]) o[k] = from[k] + (v - from[k]) * t;
    if (i >= frames) {
      off();
      done?.();
    }
  });
  return off;
}
