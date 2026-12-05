"use client";

import { createContext, useContext } from "react";
import { cached, fileFor } from "../_lib/data";
import type { Meta, Row, V } from "../_lib/types";

export type Filter = { q: string; slot: string; tier: string };

// Page state. Per-tab choices live here too, so they survive switching tabs.
export type St = {
  bracket: string; ranked: boolean; hideLow: boolean; tab: string;
  labelAll: Record<string, boolean>;
  filters: Record<string, Filter>;
  itemHero: number | "general";
  counterHero: number | null; ctMode: "hero" | "general";
  cbMe: number | null; cbEnemies: (number | null)[]; cbP: Record<string, number>; cbSlots: number; cbOpen: boolean;
  ccHero: number | null; bdHero: number | null; bdSlots: number; abHero: number | null;
  impMetric: string | null;
  vA: Record<string, number>; vHero: number | "avg"; vPrice: "average" | "own"; vStage: string; vChan: string; vOpen: boolean;
  fitHero: number | null; fitOnly: boolean; mHero: number | null;
};
export type SetSt = (p: Partial<St> | ((s: St) => Partial<St>)) => void;

export type Hero = { v: number; label: string };

export type Dash = {
  meta: Meta; st: St; set: SetSt;
  scope: string;                       // the scope the shown data belongs to
  rows: (name: string) => Row[];       // a table in the shown scope (whole table when it has no scope)
  rowsAll: (name: string) => Row[];    // a table in the "All" scope
  inScope: (name: string) => Row[];    // rows() without low-sample rows when those are hidden
  has: (name: string) => boolean;      // the table was exported
  raw: (name: string) => V;
  heroes: Hero[];
  heroName: (id: number | string | null | undefined) => string;
  firstHero: number;
};

export const scopeName = (st: Pick<St, "bracket" | "ranked">) => st.bracket + (st.ranked ? " | Ranked" : "");

export function makeDash(meta: Meta, st: St, set: SetSt, scope: string): Dash {
  const heroes: Hero[] = (meta.heroes as { id: number; name: string }[]).map(h => ({ v: h.id, label: h.name }));
  const names = new Map(heroes.map(h => [String(h.v), h.label]));
  const rows = (name: string): Row[] => cached(fileFor(meta, name, scope)) ?? [];
  return {
    meta, st, set, scope, rows,
    rowsAll: name => cached(fileFor(meta, name, "All")) ?? [],
    inScope: name => (st.hideLow ? rows(name).filter(r => !r.low_sample) : rows(name)),
    has: name => !!meta.tables?.[name],
    raw: name => cached(fileFor(meta, name, scope)),
    heroes,
    heroName: id => names.get(String(id)) ?? "?",
    firstHero: heroes[0]?.v ?? 0,
  };
}

export const DashCtx = createContext<Dash | null>(null);
export function useDash(): Dash {
  const d = useContext(DashCtx);
  if (!d) throw new Error("useDash outside the dashboard");
  return d;
}
