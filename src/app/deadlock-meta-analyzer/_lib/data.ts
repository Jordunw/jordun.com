// Data files written by deadlock-analysis (python -m dla.dashboard) into public/data/deadlock-meta:
//   meta.json             window, scopes, heroes, defaults and the table index (tables: {name: {split, rows}})
//   <table>.json          columnar rows: {column: [values]} or {column: {d: [distinct], i: [index]}}
//   <table>.<scope>.json  tables with a scope column, one file per scope (the page loads the scope it shows)
//   item_value.json       inputs of the item-value engine (raw JSON)
import type { Meta, Row, V } from "./types";

export const DATA_BASE = "/data/deadlock-meta";

const cache = new Map<string, V>();
const inflight = new Map<string, Promise<void>>();

export async function loadMeta(): Promise<Meta> {
  const r = await fetch(`${DATA_BASE}/meta.json`, { cache: "no-cache" });
  if (!r.ok) throw new Error(`meta.json: HTTP ${r.status}`);
  return r.json();
}

// columnar -> row objects (dictionary-encoded string columns expanded)
export function decode(c: Record<string, V>): Row[] {
  const keys = Object.keys(c);
  if (!keys.length) return [];
  const cols = keys.map(k => {
    const v = c[k];
    return v && !Array.isArray(v) && v.d ? (v.i as number[]).map(j => (j < 0 ? null : v.d[j])) : (v as V[]);
  });
  const n = cols[0].length, out: Row[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const o: Row = {};
    for (let k = 0; k < keys.length; k++) o[keys[k]] = cols[k][i];
    out[i] = o;
  }
  return out;
}

export const slugOf = (meta: Meta, scope: string): string =>
  (meta.scopes as { name: string; slug: string }[]).find(s => s.name === scope)?.slug ?? "all";

// file stem holding `name` for `scope` (null: the table was not exported)
export function fileFor(meta: Meta, name: string, scope: string): string | null {
  if ((meta.raw || []).includes(name)) return name;
  const t = meta.tables?.[name];
  if (!t) return null;
  return t.split ? `${name}.${slugOf(meta, scope)}` : name;
}

export const isLoaded = (file: string) => cache.has(file);
export const cached = (file: string | null): V => (file ? cache.get(file) : undefined);

export function ensure(meta: Meta, files: string[]): Promise<void> {
  return Promise.all(files.filter(f => !cache.has(f)).map(f => {
    let p = inflight.get(f);
    if (!p) {
      p = fetch(`${DATA_BASE}/${f}.json?v=${meta.version}`)
        .then(r => { if (!r.ok) throw new Error(`${f}.json: HTTP ${r.status}`); return r.json(); })
        .then(j => { cache.set(f, (meta.raw || []).includes(f) ? j : decode(j)); })
        .finally(() => inflight.delete(f));
      inflight.set(f, p);
    }
    return p;
  })).then(() => undefined);
}
