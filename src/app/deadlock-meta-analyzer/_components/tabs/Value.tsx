"use client";

import { useMemo, type ReactNode } from "react";
import IV from "../../_lib/itemvalue";
import { cap, num, pct, pp, shop } from "../../_lib/format";
import { TierLegend, withTiers } from "../../_lib/tiers";
import type { Row, V } from "../../_lib/types";
import { Combo } from "../Combo";
import { useDash } from "../ctx";
import { DataTable } from "../DataTable";
import { ppTick, Scatter } from "../Scatter";
import { Card, ItemFilterBar, LabelToggle, Note, ParamField, Seg, Sub, TierBadge, tierCol, useDebounced, useItemFilter } from "../ui";

export const V_LS = "dla.itemvalue.v1"; // edits are remembered per browser (defaults live in settings.yaml)

const VGROUPS: [string, string[], string][] = [["Defense", ["ehp", "heal"], "var(--c1)"], ["Weapon", ["weapon", "clip", "bullet_speed", "melee"], "var(--c2)"],
  ["Recovery", ["recovery"], "var(--c3)"], ["Control", ["slow", "hard_cc", "heal_denied"], "var(--c4)"],
  ["Spirit", ["spirit"], "var(--c5)"], ["Utility", ["move", "sprint", "stamina", "range", "charges", "status_resist", "souls"], "var(--c6)"]];
const CH_LABEL: Record<string, string> = { ehp: "Effective HP", heal: "In-fight healing", recovery: "Out-of-combat recovery", weapon: "Weapon damage",
  spirit: "Spirit damage", melee: "Melee damage", heal_denied: "Enemy healing denied", slow: "Slow", hard_cc: "Stun / silence / disarm",
  clip: "Clip size", bullet_speed: "Bullet speed", move: "Move speed", sprint: "Sprint speed", stamina: "Stamina", range: "Ability range",
  charges: "Ability charges", status_resist: "Status resist", souls: "Souls" };
// editable assumptions: [path in settings.item_value, label, input step]
const VPARAMS: [string, [string, string, number][]][] = [
  ["Fight", [["combat_s", "Fight length (s per minute of play)", 1], ["shoot_share", "Share of the fight spent shooting", 0.05],
    ["hit_rate", "Hit rate", 0.05], ["headshot_share", "Share of hits that are headshots", 0.05],
    ["triggers_per_fight.imbued_cast", "Imbued-ability casts per fight", 0.5], ["triggers_per_fight.melee", "Melee hits per fight", 0.5],
    ["targets", "Heroes hit by area effects", 0.25]]],
  ["Abilities", [["cast_delay", "Delay before recasting an ability (s)", 0.5], ["default_dot_s", "Damage-over-time length if unknown (s)", 0.5],
    ["ult_weight", "Extra ult (Refresher): × its own numbers", 0.25], ["root_weight", "Immobilize, relative to stun", 0.05]]],
  ["Items held for part of a game", [["alive_share", "Share of time alive", 0.05], ["sell_refund", "Share of cost refunded on sale", 0.05],
    ["item_horizon_minutes", "Minutes a stat item is held (price horizon)", 1]]],
  ["Uptime", [["cond_uptime", "Conditional effects: share of fight active", 0.05], ["low_hp_uptime", "“Below X% health” conditions", 0.05],
    ["close_share", "Weapon damage dealt within 15 m", 0.05], ["long_share", "Weapon damage dealt beyond 15 m", 0.05],
    ["stack_fill", "Average fill of stacking effects", 0.05]]],
  ["Defense and control", [["incoming_share", "Share of effective HP lost per fight", 0.05], ["ooc_efficiency", "Useful out-of-combat regen time", 0.05],
    ["stun_dps_multiple", "1 s of stun = × the enemy’s DPS", 0.25], ["slow_to_stun", "100% slow for 1 s = s of stun", 0.05],
    ["silence_weight", "Silence, relative to stun", 0.05], ["disarm_weight", "Disarm, relative to stun", 0.05]]],
  ["Other", [["team_amp", "Resist shred: extra share for teammates", 0.05], ["cdr_damage_share", "Spirit damage that scales with cooldown", 0.05],
    ["duration_damage_share", "Spirit damage that scales with duration", 0.05], ["remaining_minutes", "Minutes a souls-per-minute bonus is held", 1]]],
];
const getPath = (o: V, p: string): V => p.split(".").reduce((a, k) => a?.[k], o);
// engine overrides (top-level settings keys) from edited dotted paths; paths that no longer exist are dropped
function vOverrides(IVI: V, edits: Record<string, number>) {
  const ov: Record<string, V> = {};
  for (const [p, v] of Object.entries(edits)) {
    if (getPath(IVI.A, p) === undefined) continue;
    const [k, sub] = p.split(".");
    if (sub) ov[k] = { ...(ov[k] || IVI.A[k]), [sub]: v }; else ov[k] = v;
  }
  return ov;
}
function compute(IVI: V, hero: number | null, pricing: string, edits: Record<string, number>) {
  const opt = (e: Record<string, number>) => ({ hero, pricing, overrides: vOverrides(IVI, e) });
  const t0 = performance.now();
  const main = IV.run(IVI, opt(edits));
  const scen: Record<string, Map<string, number>> = {};  // presets on top of the current edits: how sensitive each ROI is
  for (const [s, p] of Object.entries(IVI.A.scenarios || {}))
    scen[s] = new Map(IV.run(IVI, opt({ ...edits, ...(p as Record<string, number>) })).rows.map(r => [r.item_id + "|" + r.stage, r.roi]));
  return { main, scen, ms: performance.now() - t0 };
}
const ROLE_TIP: Record<string, string> = { "Echo Shard": "Echo Shard repeats this ability: the best active non-ultimate", "Refresher": "Refresher repeats the ultimate",
  "passive": "Passive: never repeated by Echo Shard / Refresher; not affected by cooldown, duration or per-cast items" };

export default function Value() {
  const { st, set, inScope, raw } = useDash();
  const keep = useItemFilter("value");
  const IVI = raw("item_value");
  const vA = useDebounced(st.vA, 150);
  const hero = IVI?.heroes.find((h: Row) => String(h.id) === String(st.vHero)) ?? null;
  const heroId = hero ? Number(hero.id) : null;
  const vc = useMemo(() => (IVI ? compute(IVI, heroId, st.vPrice, vA) : null), [IVI, heroId, st.vPrice, vA]);
  const kStage = st.vStage === "tier" ? "mid" : st.vStage;
  const kit = useMemo(() => {
    if (!IVI) return null;
    const E = new IV.Engine(IVI, vOverrides(IVI, vA));
    return { avgRef: E.ref(kStage).describe(), all: heroId == null ? IVI.heroes.map((h: Row) => ({ hero: h.name, ...E.ref(kStage, h).describe(), rules: h.abilities.filter((a: Row) => a.src === "rule").length })) : null };
  }, [IVI, vA, kStage, heroId]);
  if (!IVI || !vc || !kit) return <div className="card"><div className="empty">Run python -m dla.analyze --only value, then rebuild the dashboard.</div></div>;

  const A0 = IVI.A, stages = Object.keys(A0.stages), scen = Object.keys(A0.scenarios || {}), units: Record<string, string> = IVI.units || {};
  const edits = Object.fromEntries(Object.entries(st.vA).filter(([p]) => getPath(A0, p) !== undefined));
  const A = { ...A0, ...vOverrides(IVI, vA) };
  const stLabel = (s: string) => (s === "tier" ? "Its tier’s stage" : `${cap(s)} (${num(A0.stages[s].souls)} souls)`);
  const presets: Record<string, Record<string, number>> = { standard: {}, ...(A0.scenarios || {}) };
  const presetLabel = (s: string) => (s === "standard" ? "Standard (settings)" : s === "custom" ? "Custom" : cap(s.replace(/_/g, " ")));
  const sig = (o: Record<string, number>) => JSON.stringify(Object.entries(o).sort());
  const curPreset = Object.entries(presets).find(([, p]) => sig(p) === sig(edits))?.[0] ?? "custom";
  const setParam = (p: string, v: number) => set(s => {
    const a = { ...s.vA };
    if (Math.abs(v - getPath(A0, p)) < 1e-9) delete a[p]; else a[p] = v;
    return { vA: a };
  });

  const fit = hero ? new Map(inScope("hero_item_fit").filter(r => r.hero_id === heroId).map(r => [r.item_id, r.effect_shrunk])) : null;
  const eff = new Map(inScope("item_effects").map(r => [r.item_id, r.effect]));
  const base = vc.main.rows.filter(r => (st.vStage === "tier" ? r.tier_stage : r.stage === st.vStage)).map(r => {
    const o: Row = { ...r, data_effect: fit ? fit.get(r.item_id) : eff.get(r.item_id) };
    for (const s of scen) o["roi_" + s] = vc.scen[s].get(r.item_id + "|" + r.stage);
    return o;
  });
  const all = withTiers(base, r => r.roi);
  const chans = Object.keys(CH_LABEL).filter(c => vc.main.rows.some(r => r["q_" + c]));
  const chan = chans.includes(st.vChan) ? st.vChan : chans[0];
  const who = hero ? hero.name : "the average hero";
  const priced = !hero ? "" : st.vPrice === "own"
    ? ` Prices calibrated on ${hero.name}: the plain stat items are 1.0× for ${hero.name} too, so this ranks items within the hero.`
    : ` ${hero.name}’s stats priced at the average hero’s rates, so items that suit the kit score above 1.0× — plain stat items included.`;
  const groups = (r: Row) => VGROUPS.map(([g, cs, c]) => [g, cs.reduce((a, k) => a + Math.max(0, r["v_" + k] || 0), 0), c] as [string, number, string]);
  const maxRoi = Math.max(1e-9, ...all.map(r => r.roi || 0));
  const stack = (r: Row) => {
    const gs = groups(r), tot = gs.reduce((a, [, v]) => a + v, 0) || 1, w = 130 * Math.min(1, Math.max(0, r.roi || 0) / maxRoi);
    return <span className="stack" style={{ width: Math.round(w) }}>{gs.filter(([, v]) => v > 0).map(([g, v, c]) => <span key={g} style={{ flex: v / tot, background: c }} title={`${g}: ${num(v)} souls`} />)}</span>;
  };
  const lines = (r: Row) => chans.filter(c => r["q_" + c]).map(c => (
    <span key={c}><br />{CH_LABEL[c]}: {num(r["q_" + c], Math.abs(r["q_" + c]) < 10 ? 2 : 0)} <Sub>{units[c] || ""} → {num(r["v_" + c])} souls</Sub></span>));
  const pts = all.filter(keep).filter(r => r.roi != null && r.data_effect != null);
  const nset = new Set([...[...pts].sort((a, b) => b.roi - a.roi).slice(0, 7), ...[...pts].sort((a, b) => a.roi - b.roi).slice(0, 3),
    ...[...pts].sort((a, b) => b.data_effect - a.data_effect).slice(0, 4)]);
  const lb = withTiers(all.filter(keep).filter(r => r["q_" + chan] > 0).map(r => ({ ...r, amount: r["q_" + chan], per1k: (r["q_" + chan] / r.cost) * 1000,
    share: r.value > 0 ? r["v_" + chan] / r.value : null })), r => r.per1k);
  const refs = vc.main.meta.refs, pr = vc.main.meta.prices, avgRef = kit.avgRef;
  const f1 = (v: number) => num(v, 1), f2 = (v: number) => num(v, 2), dmg = (v: number) => (v ? num(v) : "–");
  const labAll = st.labelAll.value;

  let kitTitle: string, kitWhy: string, kitTable: ReactNode;
  if (hero) {
    const rf = refs[kStage];
    kitTitle = `${hero.name}’s kit`;
    kitWhy = `${cap(kStage)} stage, ${num(rf.spirit_power)} spirit power. Per fight: ${num(rf.spirit_dmg_per_fight)} spirit damage from abilities (${num(rf.active_spirit_dmg_per_fight)} from cast abilities; passives do not benefit from cooldown, duration or per-cast items), +${f2(rf.spirit_dmg_per_sp)} per point of spirit power (average hero +${f2(avgRef.spirit_dmg_per_sp)}); ${num(rf.gun_dmg_per_fight)} gun damage plus ${num(rf.ability_weapon_dmg_per_fight)} weapon damage and ${num(rf.ability_melee_dmg_per_fight)} melee damage from abilities (weapon / melee items amplify these). ${f1(rf.casts_per_fight)} casts, ${f1(rf.hits_per_fight)} bullet hits and ${f2(rf.headshots_per_fight)} headshots (${f1(rf.shots_per_s)} shots/s sustained over magazine and reload; average hero ${f1(avgRef.hits_per_fight)} hits, ${f2(avgRef.headshots_per_fight)} headshots, ${f1(avgRef.casts_per_fight)} casts).`;
    const kr: Row[] = (vc.main.meta.kit[kStage] || []).map((r: Row) => ({ ...r, role: r.passive ? "passive" : r.ult ? "Refresher" : r.echo ? "Echo Shard" : "" }));
    kitTable = (
      <DataTable key={"k" + heroId} rows={kr} sort="slot" desc={false} height="300px" cols={[
        { key: "slot", label: "#", l: true, fmt: (v, r) => (r.ult ? <>{v} <Sub>ult</Sub></> : v) },
        { key: "name", label: "Ability", l: true, tip: "Tags: which item repeats the ability. rule = described in dla/ability_rules.yaml (hover for the note); gen. = automatic reading",
          fmt: (v, r) => <>{v}{r.role && <span className="chip" title={ROLE_TIP[r.role]}>{r.role}</span>}
            {r.src === "rule" ? <Sub title={r.note || ""}> rule ⓘ</Sub> : <Sub title="Generic reading of the ability data"> gen.</Sub>}</> },
        { key: "cd", label: "Cooldown", fmt: (v, r) => (r.passive ? "passive" : num(v, 1) + " s") },
        { key: "uses", label: "Casts / fight", fmt: (v, r) => (r.passive ? "–" : f2(v)) },
        { key: "dmg_cast", label: "Spirit / cast", fmt: dmg, tip: "Spirit damage per cast at this stage’s spirit power, incl. hits during the ability and area targets" },
        { key: "coef_cast", label: "+ per SP", fmt: v => (v ? f2(v) : "–"), tip: "Spirit damage one cast gains per point of spirit power" },
        { key: "wdmg_cast", label: "Weapon / cast", fmt: dmg, tip: "Weapon damage per cast: weapon-scaled ability damage, or the extra shooting of a gun buff (fire rate, bullet damage)" },
        { key: "mdmg_cast", label: "Melee / cast", fmt: dmg, tip: "Damage that scales with the hero’s melee damage" },
        { key: "dmg_fight", label: "Spirit / fight", fmt: dmg, bar: true },
        { key: "wdmg_fight", label: "Weapon / fight", fmt: dmg },
        { key: "mdmg_fight", label: "Melee / fight", fmt: dmg },
        { key: "cc_cast", label: "CC / cast", fmt: v => (v ? num(v, 2) + " s" : "–"), tip: "Stun-equivalent seconds (silence, disarm, immobilize weighted), × heroes hit" },
        { key: "slow_cast", label: "Slow / cast", fmt: v => (v ? num(v) + " %·s" : "–") },
        { key: "heal_fight", label: "Heal / fight", fmt: v => (v ? num(v) : "–") }]} />
    );
  } else {
    kitTitle = "Hero kits";
    kitWhy = `How each hero converts spirit power and bullets into item procs, at the ${kStage} stage. Pick a hero above for the per-ability breakdown.`;
    kitTable = (
      <DataTable key="kall" rows={kit.all || []} sort="spirit_dmg_per_sp" height="300px" cols={[
        { key: "hero", label: "Hero", l: true }, { key: "spirit_dmg_per_fight", label: "Spirit dmg / fight", fmt: v => num(v) },
        { key: "spirit_dmg_per_sp", label: "+ per SP / fight", fmt: f2, bar: true, tip: "What a point of spirit power is worth to this kit: drives Extra Spirit and other spirit-power items" },
        { key: "gun_dmg_per_fight", label: "Gun dmg / fight", fmt: v => num(v) },
        { key: "ability_weapon_dmg_per_fight", label: "Ability weapon dmg", fmt: v => (v ? num(v) : "–"), tip: "Weapon-scaled ability damage and gun buffs per fight: amplified by weapon damage items" },
        { key: "ability_melee_dmg_per_fight", label: "Ability melee dmg", fmt: v => (v ? num(v) : "–"), tip: "Melee-scaled ability damage per fight: amplified by melee items" },
        { key: "casts_per_fight", label: "Casts / fight", fmt: f2, tip: "Drives cast-triggered items (Mystic Burst, …)" },
        { key: "shots_per_s", label: "Shots/s (sustained)", fmt: f2 }, { key: "hits_per_fight", label: "Hits / fight", fmt: f1 },
        { key: "headshots_per_fight", label: "Headshots / fight", fmt: f2, tip: "Drives headshot items (Headshot Booster, Headhunter)" },
        { key: "rules", label: "Abilities with rules", fmt: v => v || "–" }]} />
    );
  }

  return (
    <>
      <div className="toolbar">
        <span className="grp"><span className="lbl">Hero</span>
          <Combo label="Hero" value={st.vHero} onChange={v => set({ vHero: v === "avg" ? "avg" : Number(v) })}
            options={[{ v: "avg", label: "Average hero", sep: true }, ...IVI.heroes.map((h: Row) => ({ v: h.id, label: h.name }))]} /></span>
        <span className="grp"><span className="lbl">Prices</span>
          <Seg label="Pricing" value={st.vPrice} onChange={p => set({ vPrice: p })} disabled={() => !hero} options={[
            ["average", "Average-hero rates", "Price this hero’s stats at the average hero’s rates: items that suit the kit score above 1.0×, even plain stat items"],
            ["own", "This hero’s own rates", "Calibrate on this hero: its plain stat items are 1.0×, so this ranks items within the hero"]]} /></span>
        <span className="grp"><span className="lbl">Evaluated at</span>
          <Seg label="Game stage" value={st.vStage} onChange={s => set({ vStage: s })} options={["tier", ...stages].map(s => [s, stLabel(s)] as [string, string])} /></span>
      </div>
      <div className="card">
        <details className="model" open={st.vOpen} onToggle={e => set({ vOpen: e.currentTarget.open })}>
          <summary><h2>Model assumptions</h2>
            <Sub>{Object.keys(edits).length ? `${Object.keys(edits).length} changed from the defaults · ` : "Defaults from settings.yaml · "}{presetLabel(curPreset)} · computed in {vc.ms.toFixed(0)} ms</Sub></summary>
          <div className="toolbar" style={{ marginTop: 10 }}>
            <span className="lbl">Preset</span>
            <select aria-label="Preset" value={curPreset} onChange={e => set({ vA: { ...presets[e.target.value] } })}>
              {[...Object.keys(presets), ...(curPreset === "custom" ? ["custom"] : [])].map(s => <option key={s} value={s} disabled={s === "custom"}>{presetLabel(s)}</option>)}
            </select>
            <button className="btn" type="button" onClick={() => set({ vA: {} })}>Reset to defaults</button>
          </div>
          <div className="params">
            {VPARAMS.map(([g, ps]) => [
              <h3 key={g}>{g}</h3>,
              ...ps.map(([p, lab, step]) => <ParamField key={p} label={lab} step={step} value={st.vA[p] ?? getPath(A0, p)} def={getPath(A0, p)} onChange={v => setParam(p, v)} />),
            ])}
          </div>
          <Note>Everything on this tab is recomputed in your browser from the item cards; edits are remembered on this device. Defaults come from settings.yaml (item_value); what each card property means is in dla/item_rules.yaml.</Note>
        </details>
      </div>
      <div className="toolbar"><ItemFilterBar tab="value" /></div>
      <Card title="On paper vs in practice"
        why={`x: stat value per soul from the item’s numbers alone (1.0 = as efficient as the shop’s plain stat items for the average hero). y: the item’s state-adjusted win effect in matches (this scope${hero ? `, bought on ${hero.name}` : ""}). Right and low = strong numbers that are not converting; left and high = worth more than its numbers (utility, timing, or mechanics the model does not price).`}>
        <div className="toolbar"><LabelToggle k="value" what="items" /><span className="grow" /><TierLegend /></div>
        <Scatter data={pts} x={r => r.roi} y={r => r.data_effect} label={r => r.name} tier={r => r._t} refY={0} xRef={1}
          xTick={t => Number(t.toFixed(2)) + "×"} yTick={ppTick} xTitle="ROI from the item’s numbers (souls of stats per soul)"
          yTitle={hero ? `Win effect on ${hero.name}, pp` : "Win effect in matches, pp"}
          notable={r => nset.has(r)} labelAll={labAll} height={labAll ? 640 : 460}
          tip={r => <><TierBadge t={r._t} /> <b>{r.name}</b> · {shop(r.tier)} {r.slot || ""}<br />ROI {num(r.roi, 2)}× · value {num(r.value)} souls · win effect {pp(r.data_effect)}
            {lines(r)}{r.note && <><br /><i>{r.note}</i></>}</>} />
      </Card>
      <Card title="Return on investment"
        why={(st.vStage === "tier" ? `Each item at the game stage its tier is usually bought in (T1–T2 early, T3 mid, T4 late), for ${who}.` : `Every item evaluated for ${who} at the ${st.vStage} stage.`) + priced}>
        <div className="toolbar"><span className="legend">{VGROUPS.map(([g, , c]) => <span key={g}><span className="sw" style={{ background: c }} />{g}</span>)}</span></div>
        <DataTable rows={all.filter(keep)} sort="roi" cols={[
          tierCol("ROI"), { key: "name", label: "Item", l: true, fmt: (v, r) => <>{v}{r.reference && <Sub title="Calibration item: 1.0× for the average hero"> ref</Sub>}</> },
          { key: "slot", label: "Slot type", l: true }, { key: "tier", label: "Shop", fmt: shop },
          { key: "roi", label: "ROI", fmt: v => (v == null ? "–" : num(v, 2) + "×") },
          { key: "value", label: "Value", fmt: v => num(v), tip: "Souls of plain stat items this item’s numbers are worth" },
          { key: "main_channel", label: "Breakdown", l: true, fmt: (v, r) => <>{stack(r)}<Sub>{CH_LABEL[v] || ""}</Sub></> },
          ...scen.map(s => ({ key: "roi_" + s, label: s.replace(/_/g, " "), fmt: (v: number | null) => (v == null ? "–" : num(v, 2) + "×"),
            tip: `ROI with the ${s.replace(/_/g, " ")} preset (${JSON.stringify(A0.scenarios[s])}) on top of the current assumptions` })),
          { key: "data_effect", label: hero ? `Win effect on ${hero.name}` : "Win effect", fmt: pp, tip: "State-adjusted win effect in matches (Items tab), for comparison" },
          { key: "unmodeled", label: "Unmodeled / note", l: true, fmt: (v, r) => <Sub>{[v, r.note].filter(Boolean).join(" · ")}</Sub> }]} />
        <Note>ROI = souls-equivalent value ÷ cost. For the average hero the reference items (Extra Health, Rapid Rounds, Extra Spirit, Extra Regen, …) are 1.0× by construction; for a hero at average-hero rates they move with the kit. Value = souls of plain stat items this item replaces — a second number for slot efficiency, since higher tiers concentrate value in one slot. Preset columns: ROI with that preset applied on top of the current assumptions. Unmodeled = card properties the rules do not price (ROI understates those items).</Note>
      </Card>
      <Card title={kitTitle} why={kitWhy}>
        {kitTable}
        <Note>Read from each ability’s data: cooldown → casts per fight (one {A0.combat_s}-s fight per minute, recast {A0.cast_delay} s after the cooldown), damage values by what they scale with — spirit power, weapon damage or melee damage — (per cast, per second × duration, per bullet hit, or build-up procs), gun buffs (extra shooting from fire rate / bullet damage bonuses), CC durations and healing. Passives (no cooldown) are never repeated by Echo Shard or Refresher and do not gain from cooldown, duration or per-cast items. “rule” rows follow dla/ability_rules.yaml (abilities the data alone gets wrong, e.g. Mina’s ult growing with Love Bites); “generic” rows are the automatic reading and may be off — those are the ones to check.</Note>
      </Card>
      <Card title="Per-channel leaderboard" why="Raw amounts from the item’s numbers, without any pricing: which item gives the most of one thing per soul.">
        <div className="toolbar"><span className="lbl">Channel</span>
          <select aria-label="Channel" value={chan} onChange={e => set({ vChan: e.target.value })}>{chans.map(c => <option key={c} value={c}>{CH_LABEL[c]}</option>)}</select>
          <Sub>{units[chan] ? `Unit: ${units[chan]}` : ""}</Sub></div>
        <DataTable key={chan} rows={lb} sort="per1k" height="460px" cols={[
          tierCol(`${CH_LABEL[chan]} per soul`), { key: "name", label: "Item", l: true }, { key: "tier", label: "Shop", fmt: shop }, { key: "cost", label: "Cost", fmt: v => num(v) },
          { key: "amount", label: CH_LABEL[chan] ?? chan, fmt: v => num(v, v < 10 ? 2 : 0), tip: units[chan] }, { key: "per1k", label: "per 1k souls", fmt: v => num(v, v < 10 ? 2 : 1), bar: true },
          { key: "share", label: "Share of value", fmt: pct }]} />
      </Card>
      <Card title={hero ? `${hero.name} as the reference hero` : "Reference hero (average of all heroes)"}>
        <div className="kv">
          <div><b>Fight model.</b> One fight of {A.combat_s} s per minute; {pct(A.shoot_share)} of it shooting at heroes with {pct(A.hit_rate)} hits (shots and casts come from the hero’s gun and cooldowns);
            {" "}{A.triggers_per_fight.melee} melee hits per fight; area effects hit {A.targets} heroes; conditional effects up {pct(A.cond_uptime)} of the fight.</div>
          <div><b>Incoming damage.</b> {Object.entries(A.incoming_mix as Record<string, number>).map(([k, v]) => `${pct(v)} ${k}`).join(", ")}; a fight costs {pct(A.incoming_share)} of your effective HP.
            {" "}CC is priced from the damage a disabled enemy does not deal (1 s stun = {A.stun_dps_multiple}× their DPS).</div>
          {hero && <div><b>{hero.name}.</b> Base {num(hero.max_health)} HP; gun {num(hero.dps, 1)} DPS ({num(hero.bullet, 1)} per bullet × {hero.bps}, {num(hero.rps, 2)} shots/s,
            {" "}{num(hero.clip)}-round magazine, {num(hero.reload, 2)} s reload). Kit: see the table above.</div>}
          <div><b>Procs.</b> An item with a cooldown that needs a trigger (headshot, cast, melee hit) fires on average every cooldown + 1/(trigger rate) seconds, and only if a trigger happens in the fight at all; headshots are {pct(A.headshot_share)} of bullet hits.</div>
          {stages.map(s => (
            <div key={s}><b>{stLabel(s)}.</b> {refs[s].boons} boons, {num(refs[s].hp)} HP ({num(refs[s].ehp)} effective), {num(refs[s].spirit_power, 0)} spirit power;
              {" "}{num(refs[s].weapon_dmg_per_fight)} weapon / {num(refs[s].spirit_dmg_per_fight)} spirit damage per fight. Prices{hero && st.vPrice === "average" ? " (average hero)" : ""}: 1 effective HP = {num(pr[s].ehp, 2)}, 1 weapon damage = {num(pr[s].weapon, 1)},
              {" "}1 spirit damage = {num(pr[s].spirit, 1)}, 1 s stun = {num(pr[s].hard_cc)} souls.</div>
          ))}
        </div>
      </Card>
    </>
  );
}
