"use client";

import { num, pct, ppci } from "../../_lib/format";
import { useDash } from "../ctx";
import { DataTable } from "../DataTable";
import { Card, HeroPick } from "../ui";

const AB_DEC: Record<string, [string, number]> = { unlock_1: ["First unlock", 0], t1_1: ["First T1", 1], t3_1: ["First T3 (maxed first)", 2], t3_2: ["Second T3", 3] };

export default function Abilities() {
  const { st, set, has, inScope, rows, rowsAll, heroName, firstHero } = useDash();
  if (!has("hero_ability_choices"))
    return <div className="card"><div className="empty">No ability data yet: run <code>python -m dla.analyze --only abilities</code>.</div></div>;
  const h = st.abHero ?? firstHero, hn = heroName(h);
  const ch = inScope("hero_ability_choices").filter(r => r.hero_id === h)
    .map(r => ({ ...r, dec: AB_DEC[r.decision]?.[0] ?? r.decision, dord: AB_DEC[r.decision]?.[1] ?? 9 }));
  const tm = inScope("hero_ability_timing").filter(r => r.hero_id === h).map(r => ({ ...r, ab: (r.ability ?? "?") + (r.slot === 4 ? " (ult)" : "") }));
  const nameOf = new Map(rowsAll("hero_ability_timing").filter(r => r.hero_id === h).map(r => [String(r.slot), r.ability]));
  const pa = rows("hero_ability_paths").filter(r => r.hero_id === h && r.t3_count === 3)
    .map(r => ({ ...r, label: String(r.path).split(" > ").map(x => nameOf.get(x) ?? x).join(" → ") }));
  return (
    <>
      <div className="toolbar"><span className="lbl">Hero</span><HeroPick value={h} onChange={v => set({ abHero: Number(v) })} /></div>
      <Card title={`Skill order for ${hn}`}
        why={`At each decision (first ability unlocked, first T1, which ability is maxed first and second), what players take and what it is worth: the win chance of players who took it, against what the game state at that second predicts, minus the same for ${hn}’s players who took something else at the same time.`}>
        <DataTable rows={ch} sort="dord" desc={false} cols={[
          { key: "dec", label: "Decision", l: true }, { key: "ability", label: "Ability", l: true }, { key: "share", label: "Taken by", fmt: pct },
          { key: "effect", label: "Effect", bar: true, fmt: (v, r) => ppci(v, r.effect_se), dim: r => r.effect == null || Math.abs(r.effect) < 1.96 * r.effect_se },
          { key: "median_min", label: "Usually at", fmt: v => num(v, 1) + " min" }, { key: "n", label: "Players", fmt: v => num(v) }]} />
      </Card>
      <div className="grid2">
        <Card title="T3 on time" why="Players with the ability at T3 by the stats tick after its usual T3 minute vs those without, among matches still running, against what the game state at that tick predicts.">
          <DataTable rows={tm} sort="landmark_s" desc={false} cols={[
            { key: "ab", label: "Ability", l: true }, { key: "landmark_s", label: "By", fmt: v => num(v / 60) + " min" },
            { key: "on_time_rate", label: "Have it", fmt: pct },
            { key: "on_time_effect", label: "On-time value", bar: true, fmt: (v, r) => ppci(v, r.on_time_se),
              dim: r => r.on_time_effect == null || Math.abs(r.on_time_effect) < 1.96 * r.on_time_se }]} />
        </Card>
        <Card title="Max orders" why="The order the three regular abilities reach T3, how often, and the raw win rate (not state-adjusted: finishing all three T3s goes with longer and won games).">
          <DataTable rows={pa} sort="n" cols={[{ key: "label", label: "Max order", l: true }, { key: "share", label: "Share", fmt: pct },
            { key: "raw_win_rate", label: "Win rate", fmt: pct }, { key: "n", label: "Players", fmt: v => num(v) }]} />
        </Card>
      </div>
    </>
  );
}
