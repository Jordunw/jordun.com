import type { ReactNode } from "react";

type N = number | null | undefined;
const bad = (v: N): v is null | undefined => v == null || !isFinite(v);

export const pct = (v: N) => (v == null ? "–" : (v * 100).toFixed(1) + "%");
export const pp = (v: N) => (v == null ? "–" : (v > 0 ? "+" : "") + (v * 100).toFixed(1) + " pp");
export const num = (v: N, d = 0) =>
  v == null ? "–" : Number(v).toLocaleString(undefined, { maximumFractionDigits: d, minimumFractionDigits: d });
export const ratio = (v: N) => (v == null ? "–" : "×" + Number(v).toFixed(2));
export const qfmt = (v: N) => (v == null ? "–" : v < 0.001 ? "<.001" : v.toFixed(3));
export const shop = (v: N) => (v == null ? "–" : "T" + v);
export const sgn = (v: N, d = 1) => (bad(v) ? "–" : (v > 0 ? "+" : "") + (v * 100).toFixed(d) + "%");
export const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

// signed % colored for the side `good` (+1: more is good, -1: less is good)
export const sgnc = (v: N, d = 1, good = 1): ReactNode =>
  bad(v) ? "–" : <span className={v * good > 0 ? "pos" : v * good < 0 ? "negv" : undefined}>{sgn(v, d)}</span>;
// signed pp number without the unit, colored
export const ppc = (v: N, d = 1): ReactNode =>
  bad(v) ? "–" : <span className={v > 0 ? "pos" : v < 0 ? "negv" : undefined}>{v > 0 ? "+" : ""}{(v * 100).toFixed(d)}</span>;
// "±x" 95% half-interval from a standard error (scale 100 = pp / %)
export const ci = (se: N, scale = 100, d = 1): ReactNode =>
  bad(se) ? null : <span className="sub"> ±{(1.96 * se * scale).toFixed(d)}</span>;
// value with its interval
export const ppci = (v: N, se: N): ReactNode => (v == null ? "–" : <>{pp(v)}{ci(se)}</>);

// word-prefix search ("mi" -> Mina, Mirage; "dan" -> Deadman Danny); several words must each match
export const words = (s: unknown) => String(s ?? "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
export const wordMatch = (label: unknown, qs: string[]) => {
  if (!qs.length) return true;
  const w = words(label);
  return qs.every(t => w.some(x => x.startsWith(t)));
};
