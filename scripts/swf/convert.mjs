// Converts Flash movies (SWF) into the JSON movies that src/themes/penguin/flash/player.ts plays.
//
//   node scripts/swf/convert.mjs                 convert every movie in scripts/swf/movies.json
//   node scripts/swf/convert.mjs map igloo       convert some of them
//   node scripts/swf/convert.mjs --tree <file.swf> [symbol]
//                                                print a SWF's named instances, to find the ones to script
//
// Shapes are drawn to SVG by JPEXS FFDec (https://github.com/jindrapetrik/jpexs-decompiler), which needs Java:
// set FFDEC to the folder it is installed in (default E:/apps/ffdec). FFDec also decompiles the movie's
// ActionScript, which is read for the simple timeline commands (stop(), gotoAndPlay(...)); everything else
// a movie's code did is reimplemented by hand in the theme.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseSwf } from "./swf.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const FFDEC = process.env.FFDEC ?? "E:/apps/ffdec";

const round = (v, k) => {
  const r = Math.round(v * 10 ** k) / 10 ** k;
  return Object.is(r, -0) ? 0 : r;
};
const hex = ([r, g, b]) => "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");

// ---------------------------------------------------------------------------------------------- FFDec output

function ffdec(args) {
  execFileSync("java", ["-jar", join(FFDEC, "ffdec.jar"), "-onerror", "ignore", ...args], { stdio: "pipe", maxBuffer: 1 << 28 });
}

/** Shorter numbers in FFDec's SVG ("12.0" -> "12", "0.7725490196" -> "0.7725"). */
function tidyNumbers(s) {
  return s
    .replace(/(\d+\.\d{4})\d+/g, "$1")
    .replace(/(-?\d+)\.0(?![0-9])/g, "$1")
    .replace(/(^|[^\d.])-0(?![.\d])/g, "$10");
}

/** A number as short as it can be written: 0.5 -> ".5", -0.25 -> "-.25". Coordinates are in 1/20 px steps. */
function num(v) {
  const s = String(round(v, 2));
  return s.replace(/^(-?)0\./, "$1.");
}

/** FFDec's absolute path data (M/L/Q/C/Z) rewritten with relative commands and short numbers. */
function compactPath(d) {
  const toks = d.match(/[MLQCZmlqcz]|-?\d*\.?\d+(?:e-?\d+)?/g);
  if (!toks || /[^MLQCZ\d\s.,-]/.test(d)) return d;
  const arity = { M: 2, L: 2, Q: 4, C: 6, Z: 0 };
  let out = "";
  let cmd = "";
  let prevCmd = "";
  let x = 0, y = 0, sx = 0, sy = 0;
  let i = 0;
  const push = (c, nums) => {
    if (c !== prevCmd || c === "m") out += c;
    for (const n of nums) {
      const s = num(n);
      out += /[\d.]$/.test(out) && !(s.startsWith("-") || (s.startsWith(".") && /\.\d*$/.test(out))) ? " " + s : s;
    }
    prevCmd = c === "m" ? "l" : c;
  };
  while (i < toks.length) {
    if (/[A-Z]/.test(toks[i])) cmd = toks[i++];
    if (cmd === "Z") {
      out += "z";
      prevCmd = "z";
      x = sx;
      y = sy;
      continue;
    }
    const n = arity[cmd];
    const vals = toks.slice(i, i + n).map(Number);
    i += n;
    if (vals.length < n || vals.some(Number.isNaN)) return d;
    const rel = vals.map((v, k) => v - (k % 2 ? y : x));
    push(cmd.toLowerCase(), rel);
    x = vals[n - 2];
    y = vals[n - 1];
    if (cmd === "M") {
      sx = x;
      sy = y;
      cmd = "L"; // repeated pairs after M are lines
    }
  }
  return out;
}

/** One FFDec shape SVG -> its markup in the shape's own coordinates, with ids prefixed by "§<char>-". */
function shapeMarkup(svg, id) {
  const body = svg.slice(svg.indexOf(">", svg.indexOf("<svg")) + 1, svg.lastIndexOf("</svg>"));
  // FFDec wraps the shape in <g transform="translate to the bounds">; drop that wrapper, keep the rest
  const m = body.match(/^\s*<g transform="[^"]*">([\s\S]*?)<\/g>([\s\S]*)$/);
  let out = m ? m[1] + m[2] : body;
  out = out
    .replace(/\s+xmlns(:\w+)?="[^"]*"/g, "")
    .replace(/\s+ffdec:[\w-]+="[^"]*"/g, "")
    .replace(/\bid="([^"]+)"/g, `id="§${id}-$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#§${id}-$1)`)
    .replace(/xlink:href="#([^"]+)"/g, `href="#§${id}-$1"`)
    .replace(/>\s+</g, "><")
    .trim();
  return tidyNumbers(out).replace(/ d="([^"]*)"/g, (_, d) => ` d="${compactPath(d)}"`);
}

/** Swap colors in shape markup: `swaps` maps "#rrggbb" to its replacement (any case). */
function recolor(markup, swaps) {
  if (!swaps) return markup;
  const map = new Map(Object.entries(swaps).map(([k, v]) => [k.toLowerCase(), v]));
  return markup.replace(/#[0-9a-fA-F]{6}/g, (c) => map.get(c.toLowerCase()) ?? c);
}

/** One FFDec morph shape SVG -> paths with their start and end values. */
function morphPaths(svg) {
  const paths = [];
  for (const m of svg.matchAll(/<path ([^>]*?)>([\s\S]*?)<\/path>/g)) {
    const attrs = {};
    for (const a of m[1].matchAll(/([\w-]+)="([^"]*)"/g)) attrs[a[1]] = a[2];
    const anim = {};
    for (const a of m[2].matchAll(/<animate attributeName="([\w-]+)"[^>]*values="([^"]*)"/g)) {
      anim[a[1]] = a[2].split(";").map((v) => tidyNumbers(v));
    }
    const fixed = {};
    for (const [k, v] of Object.entries(attrs)) if (!(k in anim)) fixed[k] = v;
    paths.push({ a: fixed, m: anim });
  }
  return paths;
}

/** Timeline commands from FFDec's decompiled ActionScript: { [spriteId]: { [frame]: Action[] } }. */
function timelineActions(scriptDir, swf) {
  const out = {};
  const add = (id, frame, code) => {
    const acts = parseActions(code);
    if (acts.length) ((out[id] ??= {})[frame] ??= []).push(...acts);
  };
  if (!existsSync(scriptDir)) return out;
  // AS1/2: scripts/<DefineSprite_12_name | frame_1>/frame_<n>/DoAction.as
  for (const dir of readdirSync(scriptDir)) {
    const sprite = dir.match(/^DefineSprite_(\d+)/);
    const base = join(scriptDir, dir);
    if (dir.startsWith("frame_")) {
      for (const f of readdirSync(base)) if (f.startsWith("DoAction")) add(0, +dir.slice(6), readFileSync(join(base, f), "utf8"));
    } else if (sprite) {
      for (const fd of readdirSync(base)) {
        if (!fd.startsWith("frame_")) continue;
        for (const f of readdirSync(join(base, fd))) if (f.startsWith("DoAction")) add(+sprite[1], +fd.slice(6), readFileSync(join(base, fd, f), "utf8"));
      }
    }
  }
  // AS3: a symbol's class calls addFrameScript(0, this.frame1, ...) and defines frame1() { stop(); }
  if (swf.as3) {
    for (const [name, id] of swf.symbols) {
      const file = join(scriptDir, ...name.split(".")) + ".as";
      if (!existsSync(file) || !id) continue;
      const src = readFileSync(file, "utf8");
      const call = src.match(/addFrameScript\(([^)]*)\)/);
      if (!call) continue;
      const parts = call[1].split(",").map((s) => s.trim());
      for (let i = 0; i + 1 < parts.length; i += 2) {
        const fn = parts[i + 1].replace(/^this\./, "");
        const body = src.match(new RegExp(`function ${fn}\\(\\)[^{]*\\{([\\s\\S]*?)\\n\\s*\\}`));
        if (body) add(id, +parts[i] + 1, body[1]);
      }
    }
  }
  return out;
}

/** The simple statements: stop(), play(), gotoAndStop/Play(n | "label"), and bare calls (kept as names). */
function parseActions(code) {
  const acts = [];
  for (const raw of code.split(/;\s*/)) {
    const s = raw.trim().replace(/^this\./, "");
    let m;
    if (s === "stop()") acts.push(["stop"]);
    else if (s === "play()") acts.push(["play"]);
    else if ((m = s.match(/^(gotoAndStop|gotoAndPlay)\((?:"([^"]*)"|(\d+))\)$/))) acts.push([m[1], m[2] ?? +m[3]]);
    else if ((m = s.match(/^(\w+)\(\)$/))) acts.push(["call", m[1]]);
  }
  return acts;
}

// ---------------------------------------------------------------------------------------------- timelines

function placementRecord(e) {
  const p = { d: e.depth, s: e.serial, c: e.char };
  const m = e.matrix;
  if (m && !(m[0] === 1 && m[1] === 0 && m[2] === 0 && m[3] === 1 && m[4] === 0 && m[5] === 0)) {
    p.m = [round(m[0], 5), round(m[1], 5), round(m[2], 5), round(m[3], 5), round(m[4], 2), round(m[5], 2)];
  }
  const x = e.cxform;
  if (x && x.some((v, i) => v !== (i < 4 ? 1 : 0))) p.x = x.map((v, i) => (i < 4 ? round(v, 4) : v));
  if (e.ratio) p.r = round(e.ratio / 65535, 4);
  if (e.name) p.n = e.name;
  if (e.clipDepth) p.k = e.clipDepth;
  if (e.filters?.length) p.f = e.filters.map(tidyFilter);
  if (e.blend && e.blend > 1) p.b = e.blend;
  if (e.visible === 0) p.v = 0;
  return p;
}

function tidyFilter(f) {
  const o = { ...f };
  for (const k of ["blurX", "blurY", "angle", "distance", "strength"]) if (k in o) o[k] = round(o[k], 3);
  if (o.m) o.m = o.m.map((v) => round(v, 4));
  return o;
}

/** Replay a timeline's changes into the full list of placements on each frame, deduplicated. */
function spriteDef(sprite, actions, keepPlacement = () => true, maxFrames = Infinity) {
  const list = new Map(); // depth -> entry
  let serial = 0;
  const records = [];
  const index = new Map();
  const frames = [];
  const labels = {};
  const count = Math.min(maxFrames, Math.max(sprite.frameCount, sprite.frames.length));
  for (let i = 0; i < count; i++) {
    const fr = sprite.frames[i];
    if (fr) {
      for (const op of fr.ops) {
        if (op.op === "remove") {
          list.delete(op.depth);
          continue;
        }
        const old = list.get(op.depth);
        if (op.char !== undefined && (!op.move || !old)) {
          list.set(op.depth, { ...op, serial: ++serial });
        } else if (op.char !== undefined) {
          // replace the character at this depth; unspecified properties carry over
          list.set(op.depth, { ...old, ...defined(op), serial: ++serial });
        } else if (old) {
          list.set(op.depth, { ...old, ...defined(op) });
        }
      }
      if (fr.label) labels[fr.label] ??= i + 1;
    }
    const ids = [];
    for (const e of [...list.values()].sort((a, b) => a.depth - b.depth)) {
      if (!keepPlacement(e)) continue;
      const rec = placementRecord(e);
      const key = JSON.stringify(rec);
      if (!index.has(key)) {
        index.set(key, records.length);
        records.push(rec);
      }
      ids.push(index.get(key));
    }
    frames.push(ids);
  }
  const def = { t: "sprite", n: count, p: records, f: frames };
  if (Object.keys(labels).length) def.l = labels;
  if (actions && Object.keys(actions).length) def.a = actions;
  return def;
}

function defined(op) {
  const o = {};
  for (const [k, v] of Object.entries(op)) if (v !== undefined && k !== "op" && k !== "move") o[k] = v;
  return o;
}

const ALIGN = ["left", "right", "center", "justify"];

function textDef(t, fonts) {
  const f = fonts.get(t.font);
  const d = { t: "text", b: [t.bounds.xmin, t.bounds.ymin, t.bounds.xmax, t.bounds.ymax] };
  if (f) {
    d.font = f.name;
    if (f.bold) d.bold = 1;
    if (f.italic) d.italic = 1;
    if (f.ascent !== undefined) {
      d.asc = round(f.ascent, 4);
      d.desc = round(f.descent, 4);
    }
  }
  if (t.size) d.size = t.size;
  if (t.color) {
    d.color = hex(t.color);
    if (t.color[3] !== 255) d.alpha = round(t.color[3] / 255, 3);
  }
  if (t.align !== undefined) d.align = ALIGN[t.align] ?? "left";
  if (t.leftMargin) d.ml = t.leftMargin;
  if (t.rightMargin) d.mr = t.rightMargin;
  if (t.leading) d.lead = t.leading;
  if (t.wordWrap) d.wrap = 1;
  if (t.multiline) d.multi = 1;
  if (t.autoSize) d.auto = 1;
  if (t.text) d.text = t.text;
  if (t.html) d.html = 1;
  return d;
}

function buttonDef(b) {
  const states = { up: [], over: [], down: [], hit: [] };
  const names = ["up", "over", "down", "hit"];
  for (const r of b.records.sort((x, y) => x.depth - y.depth)) {
    const rec = placementRecord({ ...r, serial: 0 });
    delete rec.s;
    names.forEach((n, i) => r.states & (1 << i) && states[n].push(rec));
  }
  return { t: "button", ...states };
}

// ---------------------------------------------------------------------------------------------- conversion

/** Characters reachable from the given ones. */
function reachable(swf, start) {
  const seen = new Set();
  const visit = (id) => {
    if (seen.has(id) || !swf.chars.has(id)) return;
    seen.add(id);
    const c = swf.chars.get(id);
    if (c.type === "sprite") for (const fr of c.frames) for (const op of fr.ops) op.char !== undefined && visit(op.char);
    if (c.type === "button") for (const r of c.records) visit(r.char);
  };
  start.forEach(visit);
  return seen;
}

/**
 * @param spec  { name, src, out, symbols?: (string | { name, id })[] (library symbols the code creates: by class or
 *                export name, or an unnamed one by character id under a name of our own), drop?: string[] (instance
 *                names to leave off the main timeline), noRoot?: true, frames?: number (keep only the main
 *                timeline's first frames, and what they use), recolor?: { [from: "#rrggbb"]: "#rrggbb" } (swap
 *                colors in the shapes) }
 */
export function convert(spec) {
  const src = resolve(ROOT, spec.src);
  const swf = parseSwf(readFileSync(src));
  const work = mkdtempSync(join(tmpdir(), "swf-"));
  try {
    ffdec(["-format", "shape:svg,morphshape:svg", "-export", "shape,morphshape,script", work, src]);
    const actions = timelineActions(join(work, "scripts"), swf);
    const drop = new Set(spec.drop ?? []);
    const keepRoot = (e) => !drop.has(e.name);

    const rootDef = spec.noRoot ? null : spriteDef(swf.root, actions[0], keepRoot, spec.frames);
    const start = [];
    if (rootDef) for (const p of rootDef.p) start.push(p.c);
    const symbols = {};
    for (const sym of spec.symbols ?? []) {
      const name = typeof sym === "string" ? sym : sym.name;
      const id = typeof sym === "string" ? (swf.symbols.get(name) ?? [...swf.symbols].find(([n]) => n.endsWith("." + name))?.[1]) : sym.id;
      if (id === undefined || !swf.chars.has(id)) throw new Error(`${spec.name}: no symbol ${name}`);
      symbols[name] = id;
      start.push(id);
    }
    const used = reachable(swf, start);

    const chars = {};
    const missing = [];
    for (const id of [...used].sort((a, b) => a - b)) {
      const c = swf.chars.get(id);
      if (c.type === "shape") {
        const f = join(work, "shapes", `${id}.svg`);
        if (!existsSync(f)) missing.push(id);
        else chars[id] = { t: "shape", svg: recolor(shapeMarkup(readFileSync(f, "utf8"), id), spec.recolor) };
      } else if (c.type === "morph") {
        const f = join(work, "morphshapes", `${id}.svg`);
        if (!existsSync(f)) missing.push(id);
        else chars[id] = { t: "morph", paths: morphPaths(readFileSync(f, "utf8")) };
      } else if (c.type === "sprite") chars[id] = spriteDef(c, actions[id]);
      else if (c.type === "text") chars[id] = textDef(c, swf.fonts);
      else if (c.type === "button") chars[id] = buttonDef(c);
    }
    if (missing.length) throw new Error(`${spec.name}: FFDec did not export shapes ${missing.join(", ")}`);

    const { stage } = swf;
    const movie = {
      v: 1,
      fps: swf.fps,
      stage: [stage.xmin, stage.ymin, stage.xmax, stage.ymax],
      chars,
      symbols,
      ...(rootDef && { root: rootDef }),
    };
    const out = resolve(ROOT, spec.out);
    const json = JSON.stringify(movie);
    writeFileSync(out, json);
    const shapes = Object.values(chars).filter((c) => c.t === "shape").length;
    const sprites = Object.values(chars).filter((c) => c.t === "sprite").length;
    console.log(`${spec.name}: ${shapes} shapes, ${sprites} clips -> ${spec.out} (${(json.length / 1024).toFixed(0)} KB)`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------------------------- inspection

function printTree(file, symbol) {
  const swf = parseSwf(readFileSync(resolve(file)));
  const names = new Map([...swf.symbols].map(([n, id]) => [id, n]));
  const start = symbol ? swf.chars.get(swf.symbols.get(symbol) ?? +symbol) : swf.root;
  const walk = (c, indent, seen) => {
    if (!c || c.type !== "sprite") return;
    const shown = new Set();
    c.frames.forEach((fr, i) => {
      for (const op of fr.ops) {
        if (op.op !== "place" || op.char === undefined) continue;
        const key = `${op.depth}:${op.char}:${op.name}`;
        if (shown.has(key)) continue;
        shown.add(key);
        const ch = swf.chars.get(op.char);
        if (!op.name && ch?.type !== "sprite" && ch?.type !== "button" && ch?.type !== "text") continue;
        const m = op.matrix ? ` at (${op.matrix[4]}, ${op.matrix[5]})` : "";
        const extra = ch?.type === "sprite" ? `, ${ch.frameCount} frames` : "";
        const lab = ch?.type === "sprite" ? ch.frames.map((f, j) => f.label && `${f.label}@${j + 1}`).filter(Boolean) : [];
        console.log(`${indent}${op.name ?? "-"}  [${ch?.type} ${op.char}${names.has(op.char) ? " " + names.get(op.char) : ""}${extra}] depth ${op.depth}, frame ${i + 1}${m}${op.filters ? " filters:" + op.filters.map((f) => f.type) : ""}${lab.length ? " labels " + lab.join(" ") : ""}`);
        if (!seen.has(op.char) && indent.length < 12) walk(ch, indent + "  ", new Set([...seen, op.char]));
      }
    });
  };
  walk(start, "", new Set());
}

// ---------------------------------------------------------------------------------------------- CLI

const args = process.argv.slice(2);
if (args[0] === "--tree") printTree(args[1], args[2]);
else {
  const all = JSON.parse(readFileSync(join(ROOT, "scripts/swf/movies.json"), "utf8"));
  const pick = args.length ? all.filter((m) => args.includes(m.name)) : all;
  if (!pick.length) throw new Error(`no such movie: ${args.join(" ")}`);
  for (const m of pick) {
    if (!existsSync(resolve(ROOT, m.src)) || !statSync(resolve(ROOT, m.src)).isFile()) throw new Error(`missing ${m.src}`);
    convert(m);
  }
}
