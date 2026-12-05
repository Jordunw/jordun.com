"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CORE_T } from "../_lib/tiers";
import type { Row } from "../_lib/types";

type Num = (d: Row) => number;
export type ScatterProps = {
  data: Row[];
  x: Num; y: Num;
  label: (d: Row) => string;
  tier: (d: Row) => number | null | undefined;
  fill?: (d: Row) => string;               // overrides the tier color
  r?: Num;                                 // point radius
  refY?: number; xRef?: number; xZero?: boolean; diag?: boolean;
  xTick: (t: number) => string; yTick: (t: number) => string;
  xTitle: string; yTitle: string;
  notable: (d: Row) => boolean;            // labelled when there is room
  labelAll?: boolean;
  height?: number;
  tip: (d: Row) => ReactNode;
};

function niceTicks(a: number, b: number, n: number) {
  const span = b - a || 1, raw = span / n, p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map(m => m * p).find(s => s >= raw) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(a / step) * step; v <= b + 1e-12; v += step) out.push(+v.toFixed(10));
  return out;
}

type Box = { x0: number; x1: number; y0: number; y1: number };
const ov = (a: Box, b: Box) => a.x1 > b.x0 && a.x0 < b.x1 && a.y1 > b.y0 && a.y0 < b.y1;

// fixed tooltip that flips to stay inside the viewport
function Tip({ at, children }: { at: { x: number; y: number }; children: ReactNode }) {
  const el = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: at.x + 14, top: at.y + 14 });
  useLayoutEffect(() => {
    const t = el.current;
    if (!t) return;
    const tw = t.offsetWidth, th = t.offsetHeight;
    setPos({
      left: at.x + 14 + tw > innerWidth ? at.x - tw - 12 : at.x + 14,
      top: at.y + 14 + th > innerHeight ? at.y - th - 12 : at.y + 14,
    });
  }, [at.x, at.y, children]);
  return createPortal(<div className="dlm"><div ref={el} className="tip" style={pos}>{children}</div></div>, document.body);
}

// Scatter with tier-colored points, collision-avoiding labels and hover tooltips.
export function Scatter(o: ScatterProps) {
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(900);
  const [hover, setHover] = useState<{ i: number; x: number; y: number } | null>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    setW(Math.max(320, el.clientWidth || 900));
    const ro = new ResizeObserver(e => {
      const w = Math.round(e[0].contentRect.width);
      if (w > 0) setW(Math.max(320, w));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="chart">
      {o.data.length ? plot(o, W, setHover) : <div className="empty">No data in this view.</div>}
      {hover && o.data[hover.i] && <Tip at={hover}>{o.tip(o.data[hover.i])}</Tip>}
    </div>
  );
}

function plot(o: ScatterProps, W: number, setHover: (h: { i: number; x: number; y: number } | null) => void) {
  const { data } = o;
  const H = o.height || 400, m = { l: 56, r: 20, t: 18, b: 40 };
  const xs = data.map(o.x), ys = data.map(o.y);
  let x0 = Math.min(...xs), x1 = Math.max(...xs);
  const xp = (x1 - x0) * 0.05 || 1;
  x0 = o.xZero ? 0 : x0 - xp; x1 += xp;
  let y0 = Math.min(...ys, o.refY ?? Infinity), y1 = Math.max(...ys, o.refY ?? -Infinity);
  const yp = (y1 - y0) * 0.08 || 0.01;
  y0 -= yp; y1 += yp;
  const X = (v: number) => m.l + ((v - x0) / (x1 - x0)) * (W - m.l - m.r);
  const Y = (v: number) => H - m.b - ((v - y0) / (y1 - y0)) * (H - m.t - m.b);

  const pts = data.map((d, i) => ({ d, i, px: X(o.x(d)), py: Y(o.y(d)), r: o.r ? o.r(d) : 5, t: o.tier(d) }));
  // labels: notable first (by distance from the middle), greedy placement in rings around each point
  const labelAll = !!o.labelAll, boxes: Box[] = [];
  const obst = pts.map(p => ({ x0: p.px - p.r, x1: p.px + p.r, y0: p.py - p.r, y1: p.py + p.r, i: p.i }));
  const mid = (Math.min(...ys) + Math.max(...ys)) / 2;
  const cand = pts.filter(p => labelAll || o.notable(p.d))
    .sort((a, b) => (Number(o.notable(b.d)) - Number(o.notable(a.d))) || Math.abs(o.y(b.d) - mid) - Math.abs(o.y(a.d) - mid));
  const rings = labelAll ? [0, 14, 28, 44] : [0, 14];
  const leaders: ReactNode[] = [], texts: ReactNode[] = [];
  for (const p of cand) {
    const txt = String(o.label(p.d)), w = txt.length * 6.1 + 2;
    let best: { x: number; y: number; a: "start" | "end" | "middle"; b: Box; k: number } | null = null, bestScore = Infinity;
    for (const [k, e] of rings.entries()) {
      const r = p.r + e;
      const spots: [number, number, "start" | "end" | "middle"][] = [[r + 4, 4, "start"], [-(r + 4), 4, "end"], [0, -(r + 5), "middle"],
        [0, r + 13, "middle"], [r + 2, -(r + 2), "start"], [r + 2, r + 11, "start"], [-(r + 2), -(r + 2), "end"], [-(r + 2), r + 11, "end"]];
      for (const [dx, dy, a] of spots) {
        const x = p.px + dx, y = p.py + dy, bx0 = a === "start" ? x : a === "end" ? x - w : x - w / 2;
        const b = { x0: bx0, x1: bx0 + w, y0: y - 9, y1: y + 3 };
        if (b.x0 < m.l - 4 || b.x1 > W - 2 || b.y0 < m.t - 2 || b.y1 > H - m.b + 2) continue;
        const score = boxes.filter(q => ov(q, b)).length * 3 + obst.filter(q => q.i !== p.i && ov(q, b)).length + k * 0.5;
        if (score < bestScore) { bestScore = score; best = { x, y, a, b, k }; }
      }
      if (bestScore < 1) break;
    }
    if (!best || (!labelAll && bestScore >= 3)) continue;
    boxes.push(best.b);
    if (best.k > 0) {  // leader from the point's edge to the label box's nearest corner
      const lx = Math.min(Math.max(p.px, best.b.x0), best.b.x1), ly = Math.min(Math.max(p.py, best.b.y0), best.b.y1);
      const dd = Math.hypot(lx - p.px, ly - p.py) || 1;
      leaders.push(<line key={p.i} x1={p.px + ((lx - p.px) / dd) * p.r} y1={p.py + ((ly - p.py) / dd) * p.r} x2={lx} y2={ly} stroke="var(--axis)" strokeWidth={1} />);
    }
    texts.push(<text key={p.i} className="pl" x={best.x} y={best.y} textAnchor={best.a}>{txt}</text>);
  }

  return (
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${o.yTitle} against ${o.xTitle}`}>
        {niceTicks(y0, y1, 6).map(t => (
          <g key={"y" + t}>
            <line x1={m.l} x2={W - m.r} y1={Y(t)} y2={Y(t)} stroke="var(--grid)" />
            <text x={m.l - 6} y={Y(t) + 4} textAnchor="end">{o.yTick(t)}</text>
          </g>
        ))}
        {niceTicks(x0, x1, Math.max(4, Math.round(W / 110))).map(t => (
          <g key={"x" + t}>
            <line x1={X(t)} x2={X(t)} y1={m.t} y2={H - m.b} stroke="var(--grid)" strokeDasharray="2 4" />
            <text x={X(t)} y={H - m.b + 16} textAnchor="middle">{o.xTick(t)}</text>
          </g>
        ))}
        {o.refY != null && <line x1={m.l} x2={W - m.r} y1={Y(o.refY)} y2={Y(o.refY)} stroke="var(--axis)" strokeWidth={1.5} />}
        {o.xRef != null && o.xRef > x0 && o.xRef < x1 && <line x1={X(o.xRef)} x2={X(o.xRef)} y1={m.t} y2={H - m.b} stroke="var(--axis)" strokeWidth={1.5} />}
        {o.diag && (() => {
          const a = Math.max(x0, y0), b = Math.min(x1, y1);
          return b > a ? <line x1={X(a)} y1={Y(a)} x2={X(b)} y2={Y(b)} stroke="var(--axis)" strokeDasharray="5 4" strokeWidth={1.5} /> : null;
        })()}
        <text className="axt" x={W - m.r} y={H - 6} textAnchor="end">{o.xTitle} →</text>
        <text className="axt" x={m.l} y={m.t - 6}>↑ {o.yTitle}</text>
        {/* big points first so small ones stay visible on top */}
        {[...pts].sort((a, b) => b.r - a.r).map(p => p.t === CORE_T
          ? <circle key={p.i} cx={p.px} cy={p.py} r={p.r + 1} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2} />
          : <circle key={p.i} cx={p.px} cy={p.py} r={p.r} strokeWidth={2} stroke="var(--surface)"
              fill={o.fill ? o.fill(p.d) : p.t == null || p.t === 3 ? "var(--t3-dot)" : `var(--t${p.t})`} />)}
        {leaders}
        {texts}
        {pts.map(p => (
          <circle key={"h" + p.i} cx={p.px} cy={p.py} r={Math.max(10, p.r + 4)} fill="transparent"
            onMouseMove={e => setHover({ i: p.i, x: e.clientX, y: e.clientY })} onMouseLeave={() => setHover(null)} />
        ))}
      </svg>
  );
}

export const ppTick = (t: number) => (t > 0 ? "+" : "") + Number((t * 100).toFixed(2));
export const minTick = (t: number) => Number(t.toFixed(1)) + "m";
export const pctTick = (t: number) => Number((t * 100).toFixed(1)) + "%";
export const sizeBy = (data: Row[], get: (d: Row) => number) => {
  const mx = Math.max(1, ...data.map(get));
  return (d: Row) => 3 + 6 * Math.sqrt((get(d) || 0) / mx);
};
// notable = the n highest and k lowest by y
export function notableSet(data: Row[], gy: (d: Row) => number, n = 7, k = 4) {
  const srt = [...data].sort((a, b) => gy(b) - gy(a));
  return new Set([...srt.slice(0, n), ...srt.slice(-k)]);
}
