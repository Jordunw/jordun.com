// A reader for the parts of the SWF format the converter needs: timelines (sprites, placements, labels),
// buttons, text fields and font metrics, plus the ids and names of everything else. Shapes are drawn by FFDec.
// Format reference: the SWF File Format Specification, version 19.
import { inflateSync } from "node:zlib";

const TAG = {
  End: 0, ShowFrame: 1, DefineShape: 2, PlaceObject: 4, RemoveObject: 5, DefineButton: 7, DoAction: 12,
  DefineShape2: 22, PlaceObject2: 26, RemoveObject2: 28, DefineShape3: 32, DefineButton2: 34, DefineEditText: 37,
  DefineSprite: 39, FrameLabel: 43, DefineMorphShape: 46, DefineFont2: 48, ExportAssets: 56, PlaceObject3: 70,
  DefineFont3: 75, SymbolClass: 76, DoABC: 82, DefineShape4: 83, DefineMorphShape2: 84,
};
const SHAPES = new Set([TAG.DefineShape, TAG.DefineShape2, TAG.DefineShape3, TAG.DefineShape4]);
const MORPHS = new Set([TAG.DefineMorphShape, TAG.DefineMorphShape2]);

class Reader {
  constructor(buf, pos = 0, end = buf.length) {
    this.buf = buf;
    this.pos = pos;
    this.end = end;
    this.bitBuf = 0;
    this.bitLen = 0;
  }
  align() {
    this.bitLen = 0;
  }
  u8() {
    this.align();
    return this.buf[this.pos++];
  }
  u16() {
    this.align();
    const v = this.buf.readUInt16LE(this.pos);
    this.pos += 2;
    return v;
  }
  s16() {
    this.align();
    const v = this.buf.readInt16LE(this.pos);
    this.pos += 2;
    return v;
  }
  u32() {
    this.align();
    const v = this.buf.readUInt32LE(this.pos);
    this.pos += 4;
    return v;
  }
  fixed() {
    // 16.16
    this.align();
    const v = this.buf.readInt32LE(this.pos) / 65536;
    this.pos += 4;
    return v;
  }
  fixed8() {
    // 8.8
    this.align();
    const v = this.buf.readInt16LE(this.pos) / 256;
    this.pos += 2;
    return v;
  }
  float() {
    this.align();
    const v = this.buf.readFloatLE(this.pos);
    this.pos += 4;
    return v;
  }
  string() {
    this.align();
    const z = this.buf.indexOf(0, this.pos);
    const s = this.buf.toString("utf8", this.pos, z);
    this.pos = z + 1;
    return s;
  }
  rgba() {
    const [r, g, b, a] = [this.u8(), this.u8(), this.u8(), this.u8()];
    return [r, g, b, a];
  }
  ub(n) {
    let v = 0;
    for (let i = 0; i < n; i++) {
      if (this.bitLen === 0) {
        this.bitBuf = this.buf[this.pos++];
        this.bitLen = 8;
      }
      this.bitLen--;
      v = v * 2 + ((this.bitBuf >> this.bitLen) & 1);
    }
    return v;
  }
  sb(n) {
    if (n === 0) return 0;
    const v = this.ub(n);
    return v >= 2 ** (n - 1) ? v - 2 ** n : v;
  }
  fb(n) {
    return this.sb(n) / 65536;
  }
  rect() {
    this.align();
    const n = this.ub(5);
    const r = [this.sb(n), this.sb(n), this.sb(n), this.sb(n)].map((v) => v / 20); // xmin xmax ymin ymax
    this.align();
    return { xmin: r[0], xmax: r[1], ymin: r[2], ymax: r[3] };
  }
  /** [a, b, c, d, tx, ty] in SVG order: x' = a x + c y + tx, y' = b x + d y + ty (pixels). */
  matrix() {
    this.align();
    let a = 1, d = 1, b = 0, c = 0;
    if (this.ub(1)) {
      const n = this.ub(5);
      a = this.fb(n);
      d = this.fb(n);
    }
    if (this.ub(1)) {
      const n = this.ub(5);
      b = this.fb(n);
      c = this.fb(n);
    }
    const n = this.ub(5);
    const tx = this.sb(n) / 20;
    const ty = this.sb(n) / 20;
    this.align();
    return [a, b, c, d, tx, ty];
  }
  /** [rMul, gMul, bMul, aMul, rAdd, gAdd, bAdd, aAdd]: multipliers as fractions, offsets in 0-255 units. */
  cxform(withAlpha) {
    this.align();
    const hasAdd = this.ub(1);
    const hasMul = this.ub(1);
    const n = this.ub(4);
    const mul = [256, 256, 256, 256];
    const add = [0, 0, 0, 0];
    const k = withAlpha ? 4 : 3;
    if (hasMul) for (let i = 0; i < k; i++) mul[i] = this.sb(n);
    if (hasAdd) for (let i = 0; i < k; i++) add[i] = this.sb(n);
    this.align();
    return [...mul.map((v) => v / 256), ...add];
  }
  filters() {
    const count = this.u8();
    const out = [];
    for (let i = 0; i < count; i++) {
      const id = this.u8();
      switch (id) {
        case 0: { // drop shadow
          const color = this.rgba();
          const [blurX, blurY, angle, distance] = [this.fixed(), this.fixed(), this.fixed(), this.fixed()];
          const strength = this.fixed8();
          const f = this.u8();
          out.push({ type: "shadow", color, blurX, blurY, angle, distance, strength, inner: !!(f & 0x80), knockout: !!(f & 0x40), passes: f & 0x1f });
          break;
        }
        case 1: { // blur
          const [blurX, blurY] = [this.fixed(), this.fixed()];
          out.push({ type: "blur", blurX, blurY, passes: this.u8() >> 3 });
          break;
        }
        case 2: { // glow
          const color = this.rgba();
          const [blurX, blurY] = [this.fixed(), this.fixed()];
          const strength = this.fixed8();
          const f = this.u8();
          out.push({ type: "glow", color, blurX, blurY, strength, inner: !!(f & 0x80), knockout: !!(f & 0x40), passes: f & 0x1f });
          break;
        }
        case 3: { // bevel: skipped (drawn without it)
          this.pos += 4 + 4 + 4 * 4 + 2 + 1;
          out.push({ type: "unsupported", id });
          break;
        }
        case 4: case 7: { // gradient glow / gradient bevel
          const n = this.u8();
          this.pos += 5 * n + 4 * 4 + 2 + 1;
          out.push({ type: "unsupported", id });
          break;
        }
        case 5: { // convolution
          const [x, y] = [this.u8(), this.u8()];
          this.pos += 8 + 4 * x * y + 4 + 1;
          out.push({ type: "unsupported", id });
          break;
        }
        case 6: { // color matrix
          const m = [];
          for (let j = 0; j < 20; j++) m.push(this.float());
          out.push({ type: "matrix", m });
          break;
        }
        default:
          throw new Error(`unknown filter ${id}`);
      }
    }
    return out;
  }
}

function* tags(r) {
  while (r.pos < r.end) {
    const head = r.u16();
    const code = head >> 6;
    let len = head & 0x3f;
    if (len === 0x3f) len = r.u32();
    const start = r.pos;
    r.pos += len;
    yield { code, start, len };
    if (code === TAG.End) return;
  }
}

function placeObject(r, code, end) {
  const p = {};
  if (code === TAG.PlaceObject) {
    p.char = r.u16();
    p.depth = r.u16();
    p.matrix = r.matrix();
    if (r.pos < end) p.cxform = r.cxform(false);
    return p;
  }
  const f = r.u8();
  const f2 = code === TAG.PlaceObject3 ? r.u8() : 0;
  p.depth = r.u16();
  p.move = !!(f & 0x01);
  if (f2 & 0x08 || (f2 & 0x10 && f & 0x02)) p.className = r.string();
  if (f & 0x02) p.char = r.u16();
  if (f & 0x04) p.matrix = r.matrix();
  if (f & 0x08) p.cxform = r.cxform(true);
  if (f & 0x10) p.ratio = r.u16();
  if (f & 0x20) p.name = r.string();
  if (f & 0x40) p.clipDepth = r.u16();
  if (f2 & 0x01) p.filters = r.filters();
  if (f2 & 0x02) p.blend = r.u8();
  if (f2 & 0x04) r.u8(); // cacheAsBitmap
  if (f2 & 0x20) p.visible = r.u8();
  return p;
}

/** A timeline (the main one or a sprite's): what each frame changes, in tag order. */
function timeline(r, end) {
  const frames = [];
  let cur = { ops: [] };
  for (const t of tags(new Reader(r.buf, r.pos, end))) {
    const tr = new Reader(r.buf, t.start, t.start + t.len);
    switch (t.code) {
      case TAG.ShowFrame:
        frames.push(cur);
        cur = { ops: [] };
        break;
      case TAG.PlaceObject:
      case TAG.PlaceObject2:
      case TAG.PlaceObject3:
        cur.ops.push({ op: "place", ...placeObject(tr, t.code, t.start + t.len) });
        break;
      case TAG.RemoveObject:
        tr.u16();
        cur.ops.push({ op: "remove", depth: tr.u16() });
        break;
      case TAG.RemoveObject2:
        cur.ops.push({ op: "remove", depth: tr.u16() });
        break;
      case TAG.FrameLabel:
        cur.label = tr.string();
        break;
      case TAG.DoAction:
        cur.hasAction = true;
        break;
    }
  }
  return frames;
}

function buttonRecords(r, end, v2) {
  const recs = [];
  while (r.pos < end) {
    const f = r.u8();
    if (f === 0) break;
    const rec = { states: f & 0x0f, char: r.u16(), depth: r.u16(), matrix: r.matrix() };
    if (v2) {
      rec.cxform = r.cxform(true);
      if (f & 0x10) rec.filters = r.filters();
      if (f & 0x20) rec.blend = r.u8();
    }
    recs.push(rec);
  }
  return recs;
}

function editText(r) {
  const id = r.u16();
  const bounds = r.rect();
  const f1 = r.u8();
  const f2 = r.u8();
  const t = { id, bounds, wordWrap: !!(f1 & 0x40), multiline: !!(f1 & 0x20), autoSize: !!(f2 & 0x40), html: !!(f2 & 0x02), border: !!(f2 & 0x08) };
  if (f1 & 0x01) t.font = r.u16();
  if (f2 & 0x80) t.fontClass = r.string();
  if (f1 & 0x01 || f2 & 0x80) t.size = r.u16() / 20;
  if (f1 & 0x04) t.color = r.rgba();
  if (f1 & 0x02) t.maxLength = r.u16();
  if (f2 & 0x20) {
    t.align = r.u8(); // 0 left, 1 right, 2 center, 3 justify
    t.leftMargin = r.u16() / 20;
    t.rightMargin = r.u16() / 20;
    t.indent = r.u16() / 20;
    t.leading = r.s16() / 20;
  }
  t.variable = r.string();
  if (f1 & 0x80) t.text = r.string();
  return t;
}

function font(r, code) {
  const id = r.u16();
  const f = r.u8();
  r.u8(); // language
  const nameLen = r.u8();
  const name = r.buf.toString("latin1", r.pos, r.pos + nameLen).replace(/\0+$/, "");
  r.pos += nameLen;
  const out = { id, name, bold: !!(f & 0x01), italic: !!(f & 0x02) };
  const numGlyphs = r.u16();
  if (!(f & 0x80) || !numGlyphs) return out; // no layout: metrics unknown
  const wideOffsets = !!(f & 0x08);
  const tableStart = r.pos;
  r.pos += numGlyphs * (wideOffsets ? 4 : 2);
  const codeTableOffset = wideOffsets ? r.u32() : r.u16();
  r.pos = tableStart + codeTableOffset + numGlyphs * (f & 0x04 ? 2 : 1); // past the code table
  const em = code === TAG.DefineFont3 ? 1024 * 20 : 1024;
  out.ascent = r.u16() / em;
  out.descent = r.u16() / em;
  out.leading = r.s16() / em;
  return out;
}

/** Parse a SWF file's bytes into its stage, main timeline and character table. */
export function parseSwf(file) {
  const sig = file.toString("latin1", 0, 3);
  if (sig === "ZWS") throw new Error("LZMA-compressed SWF: decompress it first (ffdec -decompress in.swf out.swf)");
  if (sig !== "FWS" && sig !== "CWS") throw new Error("not a SWF file");
  const body = sig === "CWS" ? Buffer.concat([file.subarray(0, 8), inflateSync(file.subarray(8))]) : file;
  const r = new Reader(body, 8);
  const stage = r.rect();
  const fps = r.u16() / 256;
  r.u16(); // frame count
  const swf = { version: file[3], stage, fps, chars: new Map(), fonts: new Map(), symbols: new Map(), as3: false, root: null };
  const rootStart = r.pos;
  for (const t of tags(r)) {
    const tr = new Reader(body, t.start, t.start + t.len);
    const end = t.start + t.len;
    if (SHAPES.has(t.code)) swf.chars.set(tr.u16(), { type: "shape" });
    else if (MORPHS.has(t.code)) swf.chars.set(tr.u16(), { type: "morph" });
    else if (t.code === TAG.DefineSprite) {
      const id = tr.u16();
      const frameCount = tr.u16();
      swf.chars.set(id, { type: "sprite", frameCount, frames: timeline(tr, end) });
    } else if (t.code === TAG.DefineButton2) {
      const id = tr.u16();
      tr.u8(); // track as menu
      tr.u16(); // action offset
      swf.chars.set(id, { type: "button", records: buttonRecords(tr, end, true) });
    } else if (t.code === TAG.DefineButton) {
      const id = tr.u16();
      swf.chars.set(id, { type: "button", records: buttonRecords(tr, end, false) });
    } else if (t.code === TAG.DefineEditText) {
      const e = editText(tr);
      swf.chars.set(e.id, { type: "text", ...e });
    } else if (t.code === TAG.DefineFont2 || t.code === TAG.DefineFont3) {
      const f = font(tr, t.code);
      swf.fonts.set(f.id, f);
    } else if (t.code === TAG.SymbolClass || t.code === TAG.ExportAssets) {
      const n = tr.u16();
      for (let i = 0; i < n; i++) {
        const id = tr.u16();
        swf.symbols.set(tr.string(), id);
      }
    } else if (t.code === 69) swf.as3 = !!(body[t.start] & 0x08); // FileAttributes
  }
  swf.root = { type: "sprite", frames: timeline(new Reader(body, rootStart), body.length) };
  swf.root.frameCount = swf.root.frames.length;
  return swf;
}
