"use client";

import { num, pct, pp, shop } from "../../_lib/format";
import { withCoreTiers } from "../../_lib/tiers";
import { useDash } from "../ctx";
import { DataTable } from "../DataTable";
import { Card, Flags, HeroPick, Note, tierCol } from "../ui";

export default function Fits() {
  const { inScope, st, set, firstHero } = useDash();
  const sel = st.fitHero ?? firstHero;
  let d = withCoreTiers(inScope("hero_item_fit").filter(r => r.hero_id === sel), r => r.effect_shrunk);
  if (st.fitOnly) d = d.filter(r => r.underused_proven || r.underused_predicted);
  return (
    <Card title="Which items fit this hero?" why="Effect on this hero, how much of that is hero-specific, and what similar playstyles predict.">
      <div className="toolbar">
        <span className="lbl">Hero</span><HeroPick value={sel} onChange={v => set({ fitHero: Number(v) })} />
        <label className="chk"><input type="checkbox" checked={st.fitOnly} onChange={e => set({ fitOnly: e.target.checked })} /> Only underused</label>
      </div>
      <DataTable rows={d} sort="effect_shrunk" cols={[
        tierCol("effect on this hero"), { key: "name", label: "Item", l: true }, { key: "tier", label: "Shop", fmt: shop }, { key: "n", label: "Buys", fmt: v => num(v) },
        { key: "buy_rate", label: "Bought", fmt: pct }, { key: "effect_shrunk", label: "Effect on hero", fmt: pp, bar: true },
        { key: "hero_specific", label: "Hero-specific", fmt: pp, bar: true }, { key: "fit_predicted", label: "Profile fit", fmt: pp, bar: true },
        { key: "median_buy_min", label: "Buy min", fmt: v => num(v, 1) }, { key: "underused_proven", label: "Underused", l: true, fmt: (v, r) => <Flags r={r} /> }]} />
      <Note>Hero-specific = effect on this hero minus the item’s average effect (shrunk toward 0 when the sample is small). Profile fit = what heroes with a similar kill mix, range, scaling and kit predict for this item (this hero’s own data left out).</Note>
    </Card>
  );
}
