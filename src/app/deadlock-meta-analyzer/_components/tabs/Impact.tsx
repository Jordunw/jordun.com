"use client";

import { ci, num, pp, sgn, sgnc, shop } from "../../_lib/format";
import { withTiers } from "../../_lib/tiers";
import type { Row } from "../../_lib/types";
import { useDash } from "../ctx";
import { DataTable } from "../DataTable";
import { ppTick, Scatter, sizeBy } from "../Scatter";
import { Card, ItemFilterBar, LabelToggle, Note, Sub, tierCol, useItemFilter } from "../ui";

const IMPACT: [string, string, number][] = [["dmg_out", "Dmg dealt", 1], ["bullet_out", "Bullet dmg", 1], ["ability_out", "Ability dmg", 1],
  ["dmg_taken", "Dmg taken", -1], ["mitigated", "Mitigated", 1], ["healing", "Healing", 1],
  ["self_heal", "Self heal", 1], ["ally_heal", "Ally healing", 1], ["ally_barrier", "Ally barriers", 1],
  ["heal_prevented", "Heal prevented", 1], ["deaths", "Deaths", -1], ["kills", "Kills", 1]];
const KIND: Record<string, [string, string, string]> = {
  snowball: ["Snowball", "var(--c2)", "Clearly better when bought ahead than from behind"],
  comeback: ["Comeback", "var(--c1)", "Clearly better when bought from behind than ahead"],
};
const kind = (r: Row) => (r.snowball == null || !r.snowball_se ? null
  : r.snowball / r.snowball_se > 2 ? "snowball" : r.snowball / r.snowball_se < -2 ? "comeback" : null);

export default function Impact() {
  const { st, set, inScope } = useDash();
  const keep = useItemFilter("impact");
  const all = inScope("item_impact");
  const avail = IMPACT.filter(([k]) => all.some(r => r[k + "_pct"] != null));
  const metric = avail.some(([k]) => k === st.impMetric) ? st.impMetric! : avail[0]?.[0];
  const [, lab, good] = IMPACT.find(([k]) => k === metric) || ["", "", 1];
  const gm = (r: Row) => (r[metric + "_pct"] == null ? null : r[metric + "_pct"] * good);
  const tiered = withTiers(all, gm);
  const pts = tiered.filter(keep).filter(r => r.win_effect_behind != null && r.win_effect_ahead != null);
  const nset = new Set([...pts].sort((a, b) => Math.abs(b.snowball ?? 0) - Math.abs(a.snowball ?? 0)).slice(0, 12));
  const labAll = st.labelAll.impact;
  return (
    <>
      <div className="toolbar">
        <ItemFilterBar tab="impact" />
        <span className="lbl">Rank by</span>
        <select aria-label="Rank by" value={metric} onChange={e => set({ impMetric: e.target.value })}>
          {avail.map(([k, l]) => <option key={k} value={k}>{l} Δ</option>)}
        </select>
      </div>
      <Card title="Does it only work when you are already winning?"
        why={<>State-adjusted win effect when the item is bought from behind (x, predicted win chance &lt; 40%) against when it is bought ahead (y, &gt; 60%). Above the dashed diagonal = worth more when ahead (snowball); below = worth more from behind (comeback / stabilising).</>}>
        <div className="toolbar">
          <LabelToggle k="impact" what="items" /><Sub>Point size = purchases</Sub><span className="grow" />
          <span className="legend">
            {Object.values(KIND).map(([l, c, t]) => <span key={l} title={t}><span className="sw" style={{ background: c }} />{l}</span>)}
            <span className="sw" style={{ background: "var(--t3-dot)" }} />Either
          </span>
        </div>
        <Scatter data={pts} x={r => r.win_effect_behind} y={r => r.win_effect_ahead} label={r => r.name} tier={() => null}
          fill={r => (KIND[kind(r) ?? ""] || ["", "var(--t3-dot)"])[1]} refY={0} xRef={0} diag
          r={sizeBy(pts, r => (r.win_n_behind || 0) + (r.win_n_ahead || 0))}
          xTick={ppTick} yTick={ppTick} xTitle="Win effect when bought from behind, pp" yTitle="Win effect when bought ahead, pp"
          notable={r => nset.has(r)} labelAll={labAll} height={labAll ? 640 : 460}
          tip={r => <><b>{r.name}</b> · {shop(r.tier)} {r.slot || ""}{kind(r) ? ` · ${KIND[kind(r)!][0]}` : ""}<br />
            Behind {pp(r.win_effect_behind)} · even {pp(r.win_effect_even)} · ahead {pp(r.win_effect_ahead)}<br />
            Ahead − behind {pp(r.snowball)} ±{(1.96 * (r.snowball_se || 0) * 100).toFixed(1)}<br />
            Dmg dealt {sgn(r.dmg_out_pct)} · taken {sgn(r.dmg_taken_pct)} · deaths {sgn(r.deaths_pct)}</>} />
      </Card>
      <Card title="What changes after buying"
        why="Per-minute rates in the stats interval before the purchase vs the interval after it (the purchase interval itself skipped), relative to the same hero buying another item of the same shop tier at the same time — so natural growth with time and souls cancels out. Shown as % of that baseline’s post-purchase rate.">
        <DataTable key={metric} rows={tiered.filter(keep)} sort={metric + "_pct"} desc={good > 0} cols={[
          tierCol(`${lab} change (direction-adjusted)`), { key: "name", label: "Item", l: true }, { key: "slot", label: "Slot type", l: true },
          { key: "tier", label: "Shop", fmt: shop }, { key: "n", label: "Purchases", fmt: v => num(v), tip: "Purchases with a before and an after window" },
          ...avail.map(([k, l, g]) => ({ key: k + "_pct", label: `${l} Δ`, tip: `${l}: change in per-minute rate after the purchase vs the same-tier baseline, % of baseline`,
            fmt: (v: number | null, r: Row) => <>{sgnc(v, 1, g)}{k === metric && ci(r[k + "_pct_se"])}</> })),
          { key: "win_effect_behind", label: "Win (behind)", fmt: pp }, { key: "win_effect_even", label: "Win (even)", fmt: pp },
          { key: "win_effect_ahead", label: "Win (ahead)", fmt: pp },
          { key: "snowball", label: "Ahead − behind", bar: true, fmt: (v, r) => (v == null ? "–" : <>{pp(v)}{kind(r) && <Sub> {KIND[kind(r)!][0]}</Sub>}</>),
            tip: "Win effect when bought ahead minus when bought from behind. Positive = snowball item" }]} />
        <Note>Damage taken often rises after defensive items: their holders stay in fights longer. Read it together with deaths and damage mitigated. Effects of items bought together in one shop visit overlap. Crowd control applied is not recorded in the match data. Starting items bought before the first stats tick (3:00) have no “before” window.</Note>
      </Card>
    </>
  );
}
