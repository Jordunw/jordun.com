"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { wordMatch, words } from "../_lib/format";
import { Badge } from "../_lib/tiers";
import type { Row } from "../_lib/types";
import { Combo, type Opt } from "./Combo";
import type { Col } from "./DataTable";
import { useDash, type Filter } from "./ctx";

export function Card({ title, why, children, className }: { title?: ReactNode; why?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={`card${className ? " " + className : ""}`}>
      {title != null && <h2>{title}</h2>}
      {why != null && <p className="why">{why}</p>}
      {children}
    </div>
  );
}

export const Note = ({ children }: { children: ReactNode }) => <p className="note">{children}</p>;
export const Sub = ({ children, title }: { children: ReactNode; title?: string }) => <span className="sub" title={title}>{children}</span>;

export function Seg<T extends string | number>({ value, options, onChange, label, disabled }: {
  value: T; options: [T, ReactNode, string?][]; onChange: (v: T) => void; label: string; disabled?: (v: T) => boolean;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([v, l, tip]) => (
        <button key={String(v)} type="button" aria-pressed={v === value} title={tip} disabled={disabled?.(v)} onClick={() => onChange(v)}>{l}</button>
      ))}
    </div>
  );
}

export function LabelToggle({ k, what }: { k: string; what: string }) {
  const { st, set } = useDash();
  return (
    <label className="chk">
      <input type="checkbox" checked={!!st.labelAll[k]} onChange={e => set(s => ({ labelAll: { ...s.labelAll, [k]: e.target.checked } }))} /> Label all {what}
    </label>
  );
}

export function HeroPick({ value, onChange, label = "Hero", extra, width, exclude }: {
  value: number | string | null | undefined; onChange: (v: number | string) => void; label?: string; extra?: Opt[]; width?: string; exclude?: number | null;
}) {
  const { heroes } = useDash();
  const opts = useMemo(() => [...(extra || []), ...heroes.filter(h => exclude == null || h.v !== exclude)], [heroes, extra, exclude]);
  return <Combo options={opts} value={value} onChange={onChange} label={label} width={width} />;
}

// ---- shared item filter (search by word prefix, slot type, shop tier); kept per tab
const SLOT_TYPES = ["Weapon", "Spirit", "Health"];
const SHOP_TIERS: [number, string][] = [[1, "T1 · 800"], [2, "T2 · 1600"], [3, "T3 · 3200"], [4, "T4 · 6400"]];
const NO_FILTER: Filter = { q: "", slot: "", tier: "" };

export function ItemFilterBar({ tab }: { tab: string }) {
  const { st, set } = useDash();
  const f = st.filters[tab] ?? NO_FILTER;
  const upd = (p: Partial<Filter>) => set(s => ({ filters: { ...s.filters, [tab]: { ...(s.filters[tab] ?? NO_FILTER), ...p } } }));
  return (
    <>
      <input type="search" placeholder="Search item…" aria-label="Search item" value={f.q} onChange={e => upd({ q: e.target.value })} />
      <select aria-label="Slot type" value={f.slot} onChange={e => upd({ slot: e.target.value })}>
        <option value="">All slot types</option>
        {SLOT_TYPES.map(s => <option key={s}>{s}</option>)}
      </select>
      <select aria-label="Shop tier" value={f.tier} onChange={e => upd({ tier: e.target.value })}>
        <option value="">All shop tiers</option>
        {SHOP_TIERS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </>
  );
}
// the current filter's row predicate (rows need name | item, slot, tier)
export function useItemFilter(tab: string): (r: Row) => boolean {
  const { st } = useDash();
  const f = st.filters[tab] ?? NO_FILTER;
  return useMemo(() => {
    const qs = words(f.q);
    return (r: Row) => wordMatch(r.name ?? r.item ?? "", qs) && (!f.slot || r.slot === f.slot) && (!f.tier || String(r.tier) === String(f.tier));
  }, [f]);
}

// ---- table helpers
export function tierCol(what: string): Col {
  return {
    key: "_t", label: "Tier", l: true, fmt: v => <TierBadge t={v} />,
    tip: `Relative tier by ${what} within this list: S ≥ +1.5 SD from the median, A ≥ +0.9, B ≥ +0.3, C within ±0.3, D, E, F mirror below`,
  };
}
export function TierBadge({ t }: { t: number | null | undefined }) {
  const { meta } = useDash();
  return <Badge t={t} coreRate={meta.core_buy_rate} />;
}

export function Flags({ r }: { r: Row }) {
  return (
    <>
      {!!r.underused_proven && <span className="flag" title="Clearly positive on this hero, but rarely bought">proven</span>}
      {!!r.underused_predicted && !r.underused_proven && <span className="flag" title="Heroes with a similar profile benefit; rarely bought on this hero">predicted</span>}
    </>
  );
}

// number input for a model parameter: keeps what is typed, reports parsed values, marks edited ones
export function ParamField({ label, value, def, step, onChange }: {
  label: string; value: number; def: number; step: number; onChange: (v: number) => void;
}) {
  const [txt, setTxt] = useState(String(value));
  useEffect(() => {
    setTxt(t => (parseFloat(t) === value ? t : String(value)));
  }, [value]);
  const changed = Math.abs(value - def) > 1e-9;
  return (
    <label className={`pf${changed ? " chg" : ""}`} title={`Default ${def}`}>
      <span>{label}</span>
      <input type="number" step={step} min={0} value={txt} onChange={e => {
        setTxt(e.target.value);
        const v = parseFloat(e.target.value);
        if (isFinite(v)) onChange(v);
      }} />
    </label>
  );
}

// value after `ms` without changes (expensive recomputation while typing)
export function useDebounced<T>(v: T, ms = 150): T {
  const [d, setD] = useState(v);
  useEffect(() => {
    const t = setTimeout(() => setD(v), ms);
    return () => clearTimeout(t);
  }, [v, ms]);
  return d;
}
