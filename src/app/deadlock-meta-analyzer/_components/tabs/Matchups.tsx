"use client";

import { num, pct, pp } from "../../_lib/format";
import { withTiers } from "../../_lib/tiers";
import { useDash } from "../ctx";
import { DataTable, type Col } from "../DataTable";
import { Card, HeroPick, tierCol } from "../ui";

export default function Matchups() {
  const { inScope, st, set, firstHero } = useDash();
  const h = st.mHero ?? firstHero;
  const vs = withTiers(inScope("hero_counters").filter(r => r.hero_a === h).map(r => ({ ...r, other: r.name_b })), r => r.effect_shrunk);
  const syn = withTiers(inScope("hero_synergy").filter(r => r.hero_a === h || r.hero_b === h)
    .map(r => ({ ...r, other: r.hero_a === h ? r.name_b : r.name_a })), r => r.effect_shrunk);
  const cols: Col[] = [tierCol("win rate above expected"), { key: "other", label: "Hero", l: true }, { key: "n", label: "Games", fmt: v => num(v) },
    { key: "win_rate", label: "Raw WR", fmt: pct }, { key: "effect_shrunk", label: "Above expected", fmt: pp, bar: true }];
  return (
    <>
      <div className="toolbar"><span className="lbl">Hero</span><HeroPick value={h} onChange={v => set({ mHero: Number(v) })} /></div>
      <div className="grid2">
        <Card title="Against enemies" why="Win rate above what both heroes’ overall strength predicts. Positive = this hero counters them.">
          <DataTable rows={vs} cols={cols} sort="effect_shrunk" height="min(70vh, 620px)" />
        </Card>
        <Card title="With allies" why="Synergy: win rate above expectation when on the same team.">
          <DataTable rows={syn} cols={cols} sort="effect_shrunk" height="min(70vh, 620px)" />
        </Card>
      </div>
    </>
  );
}
