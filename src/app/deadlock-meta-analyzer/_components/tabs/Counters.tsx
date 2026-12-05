"use client";

import { num, pp, qfmt, ratio, sgn, sgnc, shop } from "../../_lib/format";
import { TierLegend, withTiers } from "../../_lib/tiers";
import type { Row } from "../../_lib/types";
import { useDash } from "../ctx";
import { DataTable } from "../DataTable";
import { minTick, notableSet, ppTick, Scatter, sizeBy } from "../Scatter";
import { Card, HeroPick, ItemFilterBar, LabelToggle, Note, Seg, Sub, TierBadge, tierCol, useItemFilter } from "../ui";

export default function Counters() {
  const { st, set, inScope, heroName, firstHero } = useDash();
  const keep = useItemFilter("counters");
  const hid = st.counterHero ?? firstHero, name = heroName(hid);
  const ie = new Map(inScope("item_effects").map(r => [r.item_id, r]));
  const d = withTiers(inScope("item_counters").filter(r => r.enemy_hero === hid).map(r => ({
    ...r, kor: r.off_lor != null ? Math.exp(r.off_lor) : null, dor: r.def_lor != null ? Math.exp(r.def_lor) : null,
    ttd: r.dttk != null ? Math.expm1(r.dttk) : null, ttk: r.ottk != null ? Math.expm1(r.ottk) : null,
    median_buy_min: ie.get(r.item_id)?.median_buy_min, slot: ie.get(r.item_id)?.slot })), r => r.delta_shrunk);
  const general = st.ctMode === "general";
  const gy = (r: Row) => (general ? r.effect : r.effect_with);
  const src = general ? [...ie.values()].map(r => ({ ...r, item: r.name })) : d;
  // tiers are relative to everything in the chart; the filter bar only narrows what is shown
  const all = withTiers(src.filter(p => p.median_buy_min != null && gy(p) != null), gy);
  const pts = all.filter(keep);
  const nset = notableSet(pts, gy);
  const lab = st.labelAll.counters;
  return (
    <>
      <div className="toolbar"><span className="lbl">Enemy hero</span>
        <HeroPick label="Enemy hero" value={hid} onChange={v => set({ counterHero: Number(v) })} /><ItemFilterBar tab="counters" /></div>
      <Card title={general ? "Item value vs purchase time — general" : `Item value vs purchase time — against ${name}`}
        why={general ? "Each item’s state-adjusted effect over all matches, against the median minute it is bought."
          : `Each item’s effect in matches where ${name} is an enemy, against the median minute it is bought. Points are colored by tier within this chart.`}>
        <div className="toolbar">
          <Seg label="Chart mode" value={st.ctMode} onChange={m => set({ ctMode: m })} options={[["hero", `Against ${name}`], ["general", "General (all enemies)"]]} />
          <LabelToggle k="counters" what="items" /><Sub>Point size = purchases</Sub><span className="grow" /><TierLegend />
        </div>
        <Scatter data={pts} x={p => p.median_buy_min} y={gy} label={p => p.item} tier={p => p._t} refY={0} r={sizeBy(pts, p => p.n)}
          xTick={minTick} yTick={ppTick} xTitle="Typical purchase time (median minute)" yTitle={general ? "Item effect, pp" : `Effect vs ${name}, pp`}
          notable={p => nset.has(p)} labelAll={lab} height={lab ? 640 : 420}
          tip={p => <><TierBadge t={p._t} /> <b>{p.item}</b> · {shop(p.tier)} {p.slot || ""}<br />{general ? "Effect" : `Effect vs ${name}`} {pp(gy(p))} · bought ~{num(p.median_buy_min, 1)} min
            {general ? <><br />{num(p.n)} purchases</> : <>
              <br />Extra vs other enemies {pp(p.delta_shrunk)} · kill share {ratio(p.kor)} · protection {ratio(p.dor)}
              {(p.ttd != null || p.ttk != null) && <><br />Time to die to {name} {sgn(p.ttd)} · to kill {name} {sgn(p.ttk)}</>}
              {p.e_dmg_pct != null && <><br />{name}’s damage after purchase {sgn(p.e_dmg_pct)} · healing {sgn(p.e_heal_pct)}</>}
              <br />{num(p.n)} purchases vs {name}</>}</>} />
      </Card>
      <Card title={`What counters ${name}?`} why={`Items ranked by how much more they are worth when ${name} is on the enemy team, with the kill-share check.`}>
        <DataTable key={hid} rows={d.filter(keep)} sort="delta_shrunk" cols={[
          tierCol(`extra effect vs ${name}`), { key: "item", label: "Item", l: true }, { key: "slot", label: "Slot type", l: true },
          { key: "tier", label: "Shop", fmt: shop }, { key: "n", label: "Buys vs hero", fmt: v => num(v) },
          { key: "delta_shrunk", label: "Extra effect", fmt: pp, bar: true, tip: "Effect when this hero is an enemy minus effect otherwise (shrunk)" },
          { key: "effect_with", label: "Effect vs hero", fmt: pp }, { key: "kor", label: "Kill share", fmt: ratio },
          { key: "dor", label: "Protection", fmt: ratio },
          { key: "ttd", label: "Time to die", fmt: v => sgnc(v, 1, 1),
            tip: `How much longer holders take to die when ${name} gets the kill (first damage to death), beyond the item’s effect against other killers and ${name}’s effect on everyone (shrunk)` },
          { key: "ttk", label: "Time to kill", fmt: v => sgnc(v, 1, -1),
            tip: `How much faster holders kill ${name} (negative = faster), beyond the item’s effect on other victims and on ${name} in general (shrunk)` },
          { key: "e_dmg_pct", label: `${name} dmg Δ`, fmt: v => sgnc(v, 1, -1),
            tip: `Change in ${name}’s per-minute hero damage from the stats interval before to the one after the purchase, vs purchases of other items of that tier at the same time (negative = the item suppresses ${name})` },
          { key: "e_heal_pct", label: `${name} heal Δ`, fmt: v => sgnc(v, 1, -1), tip: `Same for ${name}’s healing output` },
          { key: "taken_delta_pct", label: "Your dmg taken Δ", fmt: v => sgnc(v, 1, -1),
            tip: `Change in the buyer’s damage taken after the purchase when ${name} is an enemy, minus the same change in games without ${name}` },
          { key: "median_buy_min", label: "Buy min", fmt: v => num(v, 1) },
          { key: "q_value", label: "q", fmt: qfmt }]} />
        <Note>Kill share: kills on this hero by holders vs non-holders on the same side, same match and 5-minute window, each against the kills their hero and lane predict (who a hero usually kills, and lane opponents early on), so ×1 = no preference. Protection: deaths of holders to this hero vs non-holders, against the same kind of expectation (below ×1 = the item protects against them).
          Time to die / to kill: the time from first damage to the kill in deaths between holders and {name}, beyond the item’s general effect and {name}’s (a pair-level measure, after both players’ souls).
          {" "}{name} dmg / heal Δ: what happens to the enemy’s own output (to all players, so a weak signal) right after you buy (stats interval before vs after), compared with buying another item of the same tier at the same time; unlike the win effect it does not suffer from counter-buys being made from behind. CC is not recorded in the match data.</Note>
      </Card>
    </>
  );
}
