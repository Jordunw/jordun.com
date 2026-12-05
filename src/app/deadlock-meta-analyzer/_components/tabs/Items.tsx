"use client";

import { ci, num, pct, pp, ppci, qfmt, sgnc, shop } from "../../_lib/format";
import { TierLegend, withCoreTiers, withTiers } from "../../_lib/tiers";
import type { Row } from "../../_lib/types";
import { useDash } from "../ctx";
import { DataTable } from "../DataTable";
import { minTick, notableSet, ppTick, Scatter, sizeBy } from "../Scatter";
import { Card, Flags, HeroPick, ItemFilterBar, LabelToggle, Note, Sub, TierBadge, tierCol, useItemFilter } from "../ui";

export default function Items() {
  const { meta, st, set, inScope, rowsAll, heroName } = useDash();
  const keep = useItemFilter("items");
  const general = st.itemHero === "general";
  const hn = general ? "" : heroName(st.itemHero);
  const coreTxt = `bought by ≥${Math.round((meta.core_buy_rate ?? 0.5) * 100)}% of ${hn} players`;
  const slotOf = new Map(rowsAll("item_effects").map(r => [r.item_id, r.slot]));
  const gy = (r: Row) => (general ? r.effect : r.effect_shrunk);
  const pop = general ? inScope("item_effects")
    : inScope("hero_item_fit").filter(r => r.hero_id === st.itemHero).map(r => ({ ...r, slot: slotOf.get(r.item_id) }));
  const data = (general ? withTiers(pop, gy) : withCoreTiers(pop, gy)).filter(keep);
  const core = general ? [] : data.filter(r => r.core).sort((a, b) => (a.median_buy_min ?? 99) - (b.median_buy_min ?? 99)).map((r, i) => ({ ...r, order: i + 1 }));
  const pts = data.filter(d => d.median_buy_min != null && gy(d) != null);
  const nset = notableSet(pts, gy);
  const lab = st.labelAll.items;
  return (
    <>
      <div className="toolbar">
        <span className="lbl">Buyer</span>
        <HeroPick label="Buyer hero" value={st.itemHero} onChange={v => set({ itemHero: v === "general" ? "general" : Number(v) })}
          extra={[{ v: "general", label: "General (all heroes)", sep: true }]} />
        <ItemFilterBar tab="items" />
      </div>
      {!general && (
        <Card title={`Core build — ${hn}`} why={<>Items {coreTxt}, in typical buy order. A core item’s win delta is ~0 by construction (it is most of its own baseline), so instead: at the first stats tick after its median buy time, players who already have it vs players who do not, each against the win chance their game state predicts.</>}>
          <DataTable key={String(st.itemHero)} rows={core} sort="order" desc={false} height="360px" cols={[
            { key: "order", label: "#", l: true }, { key: "name", label: "Item", l: true }, { key: "slot", label: "Slot type", l: true },
            { key: "tier", label: "Shop", fmt: shop }, { key: "buy_rate", label: "Bought", fmt: pct },
            { key: "median_buy_min", label: "Buy min", fmt: v => num(v, 1) },
            { key: "landmark_s", label: "Checked at", fmt: v => (v == null ? "–" : num(v / 60) + " min"), tip: "Stats tick at which owners and non-owners are compared" },
            { key: "on_time_rate", label: "Have it by then", fmt: pct },
            { key: "on_time_effect", label: "On-time effect", bar: true, fmt: (v, r) => ppci(v, r.on_time_se),
              tip: "Win-rate surplus of players who own it at the check vs those who do not, both against their game-state prediction. Large = falling behind on this item is costly" },
            { key: "effect_shrunk", label: "Win delta", fmt: pp, tip: "The usual item effect (vs other items of its tier), shown for reference; near 0 for core items by construction" },
            { key: "on_time_q", label: "q", fmt: qfmt }]} />
        </Card>
      )}
      <Card title={general ? "Item value vs purchase time — all heroes" : `Item value vs purchase time — ${hn}`}
        why={general
          ? "Each item’s state-adjusted effect (all buyers) against the median minute it is bought. Above the line = better than other items of its shop tier bought at the same time."
          : `Effect when bought on ${hn} (shrunk toward the item’s average when the sample is small) against the median minute ${hn} players buy it. Rings are core items, tiered separately.`}>
        <div className="toolbar">
          <LabelToggle k="items" what="items" /><Sub>Point size = purchases</Sub><span className="grow" /><TierLegend />
          {!general && <span className="legend"><span className="ring" />Core</span>}
        </div>
        <Scatter data={pts} x={d => d.median_buy_min} y={gy} label={d => d.name} tier={d => d._t} refY={0} r={sizeBy(pts, d => d.n)}
          xTick={minTick} yTick={ppTick} xTitle="Typical purchase time (median minute)" yTitle={general ? "Item effect, pp" : `Effect on ${hn}, pp`}
          notable={d => nset.has(d)} labelAll={lab} height={lab ? 640 : 440}
          tip={d => <><TierBadge t={d._t} /> <b>{d.name}</b> · {shop(d.tier)} {d.slot || ""}<br />Effect {pp(gy(d))} · bought ~{num(d.median_buy_min, 1)} min<br />
            {num(d.n)} purchases{general ? ` · helps ${pct(d.heroes_positive)} of heroes` : ` · ${pct(d.buy_rate)} of ${hn} players`}
            {!!d.core && d.on_time_effect != null && <><br />On-time effect {pp(d.on_time_effect)} (has it by {num(d.landmark_s / 60)} min: {pct(d.on_time_rate)})</>}</>} />
      </Card>
      {general ? (
        <Card title="Item effects — all heroes">
          <DataTable key="general" rows={data} sort="effect" cols={[
            tierCol("effect (all items)"), { key: "name", label: "Item", l: true }, { key: "slot", label: "Slot type", l: true }, { key: "tier", label: "Shop", fmt: shop },
            { key: "n", label: "Buys", fmt: v => num(v) }, { key: "raw_win_rate", label: "Raw WR", fmt: pct },
            { key: "expected_win_rate", label: "Expected", fmt: pct, tip: "Win rate the state model predicted at purchase" },
            { key: "effect", label: "Effect", fmt: (v, r) => <>{pp(v)}{ci(r.effect_se)}</>, bar: true },
            { key: "effect_per_1k_souls", label: "per 1k souls", fmt: pp },
            { key: "heroes_positive", label: "Breadth", fmt: pct },
            { key: "core_heroes", label: "Core on", fmt: v => (v ? `${num(v)} hero${v === 1 ? "" : "es"}` : "–"),
              tip: "Heroes on which this item is core (bought by most players); its effect there is ~0 by construction" },
            { key: "median_buy_min", label: "Buy min", fmt: v => num(v, 1) },
            { key: "sold_rate", label: "Sold", fmt: pct }, { key: "upgraded_rate", label: "Upgraded", fmt: pct },
            { key: "q_value", label: "q", fmt: qfmt, tip: "FDR-adjusted p-value" }]} />
          <Note>Breadth = share of heroes (with enough purchases) on which the item’s shrunk effect is positive. Sold / Upgraded = how often the item leaves the inventory by sale or by being built into a higher item.</Note>
        </Card>
      ) : (
        <Card title={`Item effects on ${hn}`}>
          <DataTable key={String(st.itemHero)} rows={data} sort="effect_shrunk" cols={[
            tierCol(`effect on ${hn} (situational items)`), { key: "name", label: "Item", l: true }, { key: "slot", label: "Slot type", l: true }, { key: "tier", label: "Shop", fmt: shop },
            { key: "n", label: "Buys", fmt: v => num(v) }, { key: "buy_rate", label: "Bought", fmt: pct },
            { key: "effect_shrunk", label: "Effect on hero", fmt: pp, bar: true }, { key: "hero_specific", label: "Hero-specific", fmt: pp, bar: true },
            { key: "out_dmg_out_pct", label: "Dmg dealt Δ", fmt: v => sgnc(v) }, { key: "out_dmg_taken_pct", label: "Dmg taken Δ", fmt: v => sgnc(v, 1, -1) },
            { key: "median_buy_min", label: "Buy min", fmt: v => num(v, 1) }, { key: "underused_proven", label: "Underused", l: true, fmt: (v, r) => <Flags r={r} /> }]} />
          <Note>Tiers rank situational items only; CORE items are listed in the core build above. Hero-specific = effect on this hero minus the item’s average effect. Dmg dealt / taken Δ = change in this hero’s per-minute hero damage dealt / taken from the stats interval before to the one after the purchase, vs the same hero buying another item of that tier at the same time (Item impact tab). See Hero × Item for profile-predicted fits.</Note>
        </Card>
      )}
    </>
  );
}
