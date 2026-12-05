"use client";

import { num, pct, pp, ratio, shop } from "../../_lib/format";
import { withTiers } from "../../_lib/tiers";
import { useDash } from "../ctx";
import { DataTable } from "../DataTable";
import { Card, Flags, tierCol } from "../ui";

export default function Overview() {
  const { inScope } = useDash();
  const H = "440px";
  const ie = withTiers(inScope("item_effects"), r => r.effect).filter(r => r.q_value < 0.05 && (r.heroes_positive ?? 0) >= 0.6);
  const hc = withTiers(inScope("item_counters"), r => r.delta_shrunk)
    .filter(r => r.off_lor != null && r.delta_shrunk > 0 && r.off_lor > 0 && r.q_value < 0.1)
    .map(r => ({ ...r, kor: Math.exp(r.off_lor), score: r.delta_shrunk / (r.delta_shrunk_sd || 1) + r.off_lor / (r.off_lor_sd || 1) }));
  const fits = withTiers(inScope("hero_item_fit"), r => r.effect_shrunk).filter(r => r.underused_proven || r.underused_predicted);
  const str = withTiers(inScope("hero_strength"), r => r.adj_win_rate);
  return (
    <div className="grid2 compact">
      <Card title="Generally strong items" why="State-adjusted effect vs the average item of the same shop tier; positive on most heroes that buy it.">
        <DataTable rows={ie} sort="effect" height={H} cols={[
          tierCol("item effect (all items)"), { key: "name", label: "Item", l: true }, { key: "tier", label: "Shop", fmt: shop },
          { key: "effect", label: "Effect", fmt: pp, bar: true },
          { key: "heroes_positive", label: "Heroes +", fmt: pct, tip: "Share of heroes (with enough purchases) where the shrunk effect is positive" },
          { key: "n", label: "Buys", fmt: v => num(v) }]} />
      </Card>
      <Card title="Hard counters" why={<>Item is worth more when this enemy is present <i>and</i> holders kill that enemy disproportionately often.</>}>
        <DataTable rows={hc} sort="score" height={H} cols={[
          tierCol("extra effect (all item × enemy pairs)"), { key: "item", label: "Item", l: true }, { key: "enemy", label: "vs", l: true },
          { key: "delta_shrunk", label: "Extra effect", fmt: pp, bar: true },
          { key: "kor", label: "Kill share", fmt: ratio, tip: "Kills by holders on this hero vs non-holders (same match & time), each against what their hero and lane predict" },
          { key: "score", label: "Score", fmt: v => num(v, 1), tip: "Sum of the two z-scores" }]} />
      </Card>
      <Card title="Underused hero fits" why="Strong on a hero (proven, or predicted from similar playstyles) but rarely bought there.">
        <DataTable rows={fits} sort="effect_shrunk" height={H} cols={[
          tierCol("effect on hero (all hero × item pairs)"), { key: "hero", label: "Hero", l: true }, { key: "name", label: "Item", l: true },
          { key: "effect_shrunk", label: "Effect on hero", fmt: pp, bar: true }, { key: "buy_rate", label: "Bought", fmt: pct },
          { key: "underused_proven", label: "Underused", l: true, fmt: (v, r) => <Flags r={r} /> }]} />
      </Card>
      <Card title="Hero strength" why="Draft-model win rate vs an average hero, adjusted for skill and teammates.">
        <DataTable rows={str} sort="adj_win_rate" height={H} cols={[
          tierCol("adjusted win rate"), { key: "hero", label: "Hero", l: true }, { key: "adj_win_rate", label: "Adj. win rate", fmt: pct },
          { key: "strength_logit", label: "Strength", fmt: v => num(v, 3), bar: true }]} />
      </Card>
    </div>
  );
}
