"use client";

import { Component, useCallback, useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import { montserrat } from "@/app/fonts/fonts";
import { ensure, fileFor, isLoaded, loadMeta } from "../_lib/data";
import { num } from "../_lib/format";
import type { Meta } from "../_lib/types";
import { DashCtx, makeDash, scopeName, type SetSt, type St } from "./ctx";
import { Seg } from "./ui";
import Abilities from "./tabs/Abilities";
import Builds from "./tabs/Builds";
import CC from "./tabs/CC";
import Counterbuy, { CB_LS } from "./tabs/Counterbuy";
import Counters from "./tabs/Counters";
import Fits from "./tabs/Fits";
import Heroes from "./tabs/Heroes";
import Impact from "./tabs/Impact";
import Items from "./tabs/Items";
import Matchups from "./tabs/Matchups";
import Method from "./tabs/Method";
import Overview from "./tabs/Overview";
import Patch from "./tabs/Patch";
import Profiles from "./tabs/Profiles";
import Value, { V_LS } from "./tabs/Value";

// [key, label, component, tables it needs ("name@All" = that table's All scope whatever scope is shown)]
const TABS: [string, string, ComponentType, string[]][] = [
  ["overview", "Overview", Overview, ["item_effects", "item_counters", "hero_item_fit", "hero_strength"]],
  ["heroes", "Heroes", Heroes, ["hero_stats", "hero_strength"]],
  ["items", "Items", Items, ["item_effects", "hero_item_fit", "item_effects@All"]],
  ["counters", "Item counters", Counters, ["item_effects", "item_counters"]],
  ["counterbuy", "Counterbuy planner", Counterbuy, ["item_effects", "item_counters", "hero_item_fit", "hero_counters", "hero_stats", "hero_profiles"]],
  ["impact", "Item impact", Impact, ["item_impact"]],
  ["cc", "Crowd control", CC, ["cc_items", "hero_cc_profile", "cc_channel_hero", "cc_channel_holder", "cc_channel_items",
    "cc_channel_counters", "cc_provocation", "cc_counter_response", "hero_counter_holdings"]],
  ["builds", "Builds", Builds, ["hero_builds", "hero_build_items", "hero_build_swaps", "item_effects@All", "item_counters"]],
  ["abilities", "Ability builds", Abilities, ["hero_ability_choices", "hero_ability_timing", "hero_ability_timing@All", "hero_ability_paths"]],
  ["value", "Item value", Value, ["item_value", "item_effects", "hero_item_fit"]],
  ["fits", "Hero × Item", Fits, ["hero_item_fit"]],
  ["matchups", "Hero matchups", Matchups, ["hero_counters", "hero_synergy"]],
  ["profiles", "Playstyle profiles", Profiles, ["hero_profiles"]],
  ["patch", "Patch changes", Patch, ["patch_heroes", "patch_items"]],
  ["method", "Method", Method, []],
];
const TAB = new Map(TABS.map(t => [t[0], t]));

function filesFor(meta: Meta, tab: string, scope: string): string[] {
  return (TAB.get(tab)?.[3] ?? []).map(n => {
    const [name, sc] = n.split("@");
    return fileFor(meta, name, sc ?? scope);
  }).filter((f): f is string => !!f);
}

function stored(key: string) {
  try { return JSON.parse(localStorage.getItem(key) || "{}") || {}; } catch { return {}; }
}

function initState(meta: Meta): St {
  let tab = "overview", bracket: string = meta.focus_bracket || "All";
  try {  // deep link: #tab or #tab/bracket (e.g. #counters/Emissary-Phantom)
    const [t, b] = decodeURIComponent(location.hash.slice(1)).split("/");
    if (t && TAB.has(t)) tab = t;
    if (b && (b === "All" || meta.brackets.includes(b))) bracket = b;
  } catch { /* malformed hash */ }
  const cb = stored(CB_LS), v = stored(V_LS);
  return {
    bracket, ranked: false, hideLow: true, tab, labelAll: {}, filters: {},
    itemHero: "general", counterHero: null, ctMode: "hero",
    cbMe: cb.me ?? null, cbEnemies: cb.enemies || [null, null, null, null, null, null], cbP: cb.p || {},
    cbSlots: cb.slots || meta.counterbuy?.slots || 2, cbOpen: false,
    ccHero: null, bdHero: null, bdSlots: 1, abHero: null, impMetric: null,
    vA: v.a || {}, vHero: "avg", vPrice: "average", vStage: "tier", vChan: "heal", vOpen: false,
    fitHero: null, fitOnly: false, mHero: null,
  };
}

class TabBoundary extends Component<{ children: ReactNode }, { err: string | null }> {
  state = { err: null as string | null };
  static getDerivedStateFromError(e: unknown) { return { err: String((e as Error)?.message ?? e) }; }
  render() {
    return this.state.err
      ? <div className="card"><div className="empty">This tab failed to render: {this.state.err}</div></div>
      : this.props.children;
  }
}

function Header({ meta, status }: { meta?: Meta; status?: ReactNode }) {
  return (
    <header>
      <h1 className={montserrat.className}>Deadlock Meta Lab</h1>
      <div className="sub">
        {meta
          ? `Patch window ${meta.patch_start} → ${meta.last_match} UTC · ${num(meta.in_scope)} matches in scope (${num(meta.ranked)} ranked of ${num(meta.matches)}) · game build ${meta.game_version} · generated ${meta.generated}`
          : status}
      </div>
    </header>
  );
}

export default function Dashboard() {
  const [meta, setMeta] = useState<Meta | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { loadMeta().then(setMeta, e => setErr(String(e?.message ?? e))); }, []);
  if (!meta)
    return <div className="dlm"><div className="wrap"><Header status={err ? `Could not load the data (${err}).` : "Loading data…"} /></div></div>;
  return <Inner meta={meta} />;
}

function Inner({ meta }: { meta: Meta }) {
  const [st, setSt] = useState<St>(() => initState(meta));
  const set: SetSt = useCallback(p => setSt(s => ({ ...s, ...(typeof p === "function" ? p(s) : p) })), []);
  const want = scopeName(st);
  const [shown, setShown] = useState<{ tab: string; scope: string } | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);

  // load what the requested tab needs for the requested scope; keep showing the old view until it is there
  useEffect(() => {
    let live = true;
    const files = filesFor(meta, st.tab, want);
    setLoadErr(null);
    if (files.every(isLoaded)) { setShown({ tab: st.tab, scope: want }); return; }
    ensure(meta, files).then(
      () => { if (live) setShown({ tab: st.tab, scope: want }); },
      e => { if (live) setLoadErr(String(e?.message ?? e)); });
    return () => { live = false; };
  }, [meta, st.tab, want]);

  useEffect(() => {
    try { history.replaceState(history.state, "", "#" + st.tab + "/" + encodeURIComponent(st.bracket)); } catch { /* sandboxed */ }
  }, [st.tab, st.bracket]);
  useEffect(() => {  // planner choices and item-value edits are remembered on this device
    try { localStorage.setItem(CB_LS, JSON.stringify({ me: st.cbMe, enemies: st.cbEnemies, p: st.cbP, slots: st.cbSlots })); } catch { /* storage unavailable */ }
  }, [st.cbMe, st.cbEnemies, st.cbP, st.cbSlots]);
  useEffect(() => {
    try { localStorage.setItem(V_LS, JSON.stringify({ a: st.vA })); } catch { /* storage unavailable */ }
  }, [st.vA]);

  const dash = useMemo(() => makeDash(meta, st, set, shown?.scope ?? want), [meta, st, set, shown?.scope, want]);
  const loading = !shown || shown.tab !== st.tab || shown.scope !== want;
  const View = shown ? TAB.get(shown.tab)?.[2] : null;
  return (
    <DashCtx.Provider value={dash}>
      <div className="dlm">
        <div className="wrap">
          <Header meta={meta} />
          <div className="controls">
            <Seg label="Rank bracket" value={st.bracket} onChange={b => set({ bracket: b })}
              options={["All", ...(meta.brackets as string[])].map(b => [b, b === "All" ? "All ranks" : b] as [string, string])} />
            <label className="chk"><input type="checkbox" checked={st.ranked} onChange={e => set({ ranked: e.target.checked })} /> Ranked only</label>
            <label className="chk"><input type="checkbox" checked={st.hideLow} onChange={e => set({ hideLow: e.target.checked })} /> Hide low-sample rows</label>
            <span className="sub">{num(meta.matches_by_scope?.[want] || 0)} matches in this scope</span>
            {loadErr ? <span className="sub negv">Could not load: {loadErr}</span> : loading && <span className="sub loading">Loading…</span>}
          </div>
          <nav className="tabs" role="tablist">
            {TABS.map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={k === st.tab} onClick={() => set({ tab: k })}>{l}</button>
            ))}
          </nav>
          <section key={shown?.tab}>
            {View && <TabBoundary><View /></TabBoundary>}
          </section>
        </div>
      </div>
    </DashCtx.Provider>
  );
}
