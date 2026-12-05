"use client";

import { num, pct } from "../../_lib/format";
import { TierLegend, withTiers } from "../../_lib/tiers";
import { useDash } from "../ctx";
import { DataTable } from "../DataTable";
import { notableSet, pctTick, Scatter } from "../Scatter";
import { Card, LabelToggle, Note, Sub, TierBadge, tierCol } from "../ui";

export default function Heroes() {
  const { inScope, st } = useDash();
  const str = new Map(inScope("hero_strength").map(r => [r.hero_id, r]));
  const data = withTiers(inScope("hero_stats").map(r => ({ ...r, ...(str.get(r.hero_id) || {}) })), r => r.adj_win_rate);
  const pd = data.filter(d => d.adj_win_rate != null && d.pick_rate != null);
  const nset = notableSet(pd, d => d.adj_win_rate, 5, 3);
  return (
    <>
      <Card title="Strength vs popularity" why="Adjusted win rate (draft model) against pick rate. Upper-left = strong but under-picked.">
        <div className="toolbar"><LabelToggle k="heroes" what="heroes" /><span className="grow" /><TierLegend /></div>
        <Scatter data={pd} x={d => d.pick_rate} y={d => d.adj_win_rate} label={d => d.hero} tier={d => d._t} refY={0.5} xZero
          xTick={pctTick} yTick={pctTick} xTitle="Pick rate" yTitle="Adj. win rate" notable={d => nset.has(d)} labelAll={st.labelAll.heroes}
          tip={d => <><TierBadge t={d._t} /> <b>{d.hero}</b><br />Adj. WR {pct(d.adj_win_rate)} · Raw {pct(d.win_rate)}<br />
            Pick {pct(d.pick_rate)} · Ban {pct(d.ban_rate)} · {num(d.games)} games</>} />
      </Card>
      <Card title="All heroes">
        <DataTable rows={data} sort="adj_win_rate" cols={[
          tierCol("adjusted win rate"), { key: "hero", label: "Hero", l: true }, { key: "games", label: "Games", fmt: v => num(v) },
          { key: "pick_rate", label: "Pick", fmt: pct }, { key: "ban_rate", label: "Ban", fmt: pct },
          { key: "win_rate", label: "Raw WR", fmt: pct },
          { key: "adj_win_rate", label: "Adj. WR", fmt: (v, r) => <>{pct(v)} <Sub>±{pct((r.adj_wr_hi - r.adj_wr_lo) / 2)}</Sub></> },
          { key: "strength_logit", label: "Strength", fmt: v => num(v, 3), bar: true },
          { key: "wr_<25m", label: "<25m", fmt: pct }, { key: "wr_25-35m", label: "25–35m", fmt: pct },
          { key: "wr_35-45m", label: "35–45m", fmt: pct }, { key: "wr_45m+", label: "45m+", fmt: pct },
          { key: "souls_per_min", label: "Souls/min", fmt: v => num(v) },
          { key: "kills", label: "K/D/A", fmt: (v, r) => `${num(r.kills, 1)} / ${num(r.deaths, 1)} / ${num(r.assists, 1)}` }]} />
        <Note>Adj. WR controls for teammates, opponents, skill difference, side and mode. Raw WR does not. Length columns show raw WR by match duration (early vs late-game heroes).</Note>
      </Card>
    </>
  );
}
