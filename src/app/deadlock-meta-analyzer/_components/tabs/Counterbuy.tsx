"use client";

import { cbDef, cbModel, CB_P, CB_W, type Scored } from "../../_lib/counterbuy";
import { num, pct, pp, ppc, shop } from "../../_lib/format";
import { withTiers } from "../../_lib/tiers";
import type { Row } from "../../_lib/types";
import { useDash } from "../ctx";
import { DataTable } from "../DataTable";
import { Card, HeroPick, ItemFilterBar, Note, ParamField, Seg, Sub, tierCol, useItemFilter } from "../ui";

export const CB_LS = "dla.counterbuy.v1";
const EMPTY6 = [null, null, null, null, null, null];

// enemy picker row shared with the Builds tab
export function EnemyPicks({ exclude, width = "180px" }: { exclude: number | null; width?: string }) {
  const { st, set } = useDash();
  return (
    <div className="enemies">
      {st.cbEnemies.map((e, i) => (
        <HeroPick key={i} label={`Enemy ${i + 1}`} width={width} value={e ?? ""} exclude={exclude} extra={[{ v: "", label: "(empty)", sep: true }]}
          onChange={v => set(s => ({ cbEnemies: s.cbEnemies.map((x, j) => (j === i ? (v === "" ? null : Number(v)) : x)) }))} />
      ))}
    </div>
  );
}
export const pickedEnemies = (en: (number | null)[]) => [...new Set(en.filter((x): x is number => x != null))];

export default function Counterbuy() {
  const d = useDash();
  const { st, set, inScope, heroName } = d;
  const keep = useItemFilter("counterbuy");
  const M = cbModel(d);
  const me = st.cbMe, enemies = pickedEnemies(st.cbEnemies);
  const items = inScope("item_effects").map(r => ({ item_id: r.item_id, name: r.name, slot: r.slot, tier: r.tier, cost: r.cost, effect: r.effect, buy_min: r.median_buy_min }));
  const fitRows = new Map<number, Row>(me != null ? inScope("hero_item_fit").filter(r => r.hero_id === me).map(r => [r.item_id, r]) : []);
  const genEff = new Map(items.map(r => [r.item_id, r.effect as number | null]));
  const fitOf = (id: number) => (me != null ? fitRows.get(id)?.effect_shrunk ?? null : genEff.get(id) ?? null);
  const isCore = (id: number) => !!fitRows.get(id)?.core;
  const setP = (k: string, v: number) => set(s => {
    const p = { ...s.cbP };
    if (Math.abs(v - cbDef(M.CB, k)) < 1e-9) delete p[k]; else p[k] = v;
    return { cbP: p };
  });
  const nCh = Object.keys(st.cbP).length;

  // ---- this comp
  const ew = M.threats(me, enemies), mix = M.mix(ew), mm = M.mixMult(mix, M.par("damage_mix_weight"));
  let scored: Scored[] = [], picks: Scored[] = [], coreHits: Scored[] = [];
  if (enemies.length) {
    scored = M.score(items, ew, fitOf).filter(r => enemies.some(e => r.per[e] != null));
    // recommended set: greedy, each enemy's need shrinks once an item covers it; core items use no slot
    const need = new Map(enemies.map(e => [e, 1]));
    const cover = (r: Scored) => { for (const e of enemies) need.set(e, need.get(e)! * (1 - 0.6 * Math.min(1, Math.max(0, r.per[e] ?? 0) / M.strong))); };
    coreHits = scored.filter(r => isCore(r.item_id) && r.comp > 0).sort((a, b) => b.comp - a.comp);
    coreHits.forEach(cover);
    for (let k = 0; k < st.cbSlots; k++) {
      const cand = M.score(items.filter(it => !isCore(it.item_id) && !picks.some(p => p.item_id === it.item_id)), ew, fitOf, need)
        .filter(r => r.comp > 0).sort((a, b) => b.score - a.score)[0];
      if (!cand) break;
      picks = [...picks, cand];
      cover(cand);
    }
  }
  const who = (r: Scored) => {
    const hit = enemies.map(e => [e, r.per[e]] as [number, number | null]).filter((x): x is [number, number] => x[1] != null && x[1] > 0.5 * M.unit)
      .sort((a, b) => b[1] - a[1]);
    return hit.length ? hit.map(([e, c], i) => <span key={e}>{i ? ", " : ""}{heroName(e)} <Sub>{ppc(c)}</Sub></span>)
      : <Sub>no strong counter, value from breadth or fit</Sub>;
  };
  const withPer = (rs: Scored[], p: string) => rs.map(r => ({ ...r, ...Object.fromEntries(Object.entries(r.per).map(([e, c]) => [p + e, c])) }));
  const stackFmt = (v: number) => (v > 1 ? `+${Math.round((v - 1) * 100)}%` : "–");

  // ---- the meta
  const nMeta = M.CB.meta_heroes || 12;
  const metaH = [...inScope("hero_stats")].filter(r => r.hero_id !== me).sort((a, b) => (b.pick_rate || 0) - (a.pick_rate || 0)).slice(0, nMeta);
  const avgPick = metaH.reduce((a, r) => a + (r.pick_rate || 0), 0) / Math.max(1, metaH.length);
  const mt = M.threats(me, metaH.map(r => r.hero_id)).map((t, i) => ({ ...t, w: (t.w * (metaH[i].pick_rate || 0)) / (avgPick || 1) }));
  const ms = M.score(items, mt, fitOf).filter(r => metaH.some(m => r.per[m.hero_id] != null));
  const a = M.par("soul_vs_slot");

  return (
    <>
      <div className="toolbar">
        <span className="grp"><span className="lbl">Your hero</span>
          <HeroPick label="Your hero" value={me ?? ""} extra={[{ v: "", label: "(any hero)", sep: true }]} onChange={v => set({ cbMe: v === "" ? null : Number(v) })} /></span>
        <span className="grp"><span className="lbl">Counter slots</span>
          <Seg label="Counter slots" value={st.cbSlots} onChange={n => set({ cbSlots: n })} options={[1, 2, 3].map(n => [n, String(n)] as [number, string])} /></span>
      </div>
      <Card title="Enemy team" why="Pick the heroes you are playing against. Each one is weighted by how hard it counters your hero (Hero matchups); items are scored by how strongly they counter each of them.">
        <EnemyPicks exclude={me} />
        <div className="toolbar" style={{ marginTop: 10 }}>
          <button className="btn" type="button" onClick={() => set({ cbEnemies: [...EMPTY6] })}>Clear enemies</button>
          {!!enemies.length && (
            <span className="sub">
              {ew.map(t => (
                <span key={t.e} className="chip" title={`${t.matchup == null ? "no matchup data" : `${heroName(me)} vs ${heroName(t.e)}: ${pp(t.matchup)} win effect`}; strongest around ${num(M.spikes.get(t.e), 0)} min (win rate by match length)`}>
                  {heroName(t.e)}{me != null ? ` · ${t.matchup == null ? "–" : pp(t.matchup)} · ×${num(t.w, 2)}` : ""} · spike ~{num(M.spikes.get(t.e), 0)}m
                </span>
              ))}
              <br />This comp deals ~{pct(mix.comp)} spirit / {pct(1 - mix.comp)} gun damage (average hero {pct(mix.avg)} spirit): spirit-defense items ×{num(mm.spirit, 2)}, bullet-defense items ×{num(mm.bullet, 2)}.
            </span>
          )}
        </div>
      </Card>
      <div className="card">
        <details className="model" open={st.cbOpen} onToggle={e => set({ cbOpen: e.currentTarget.open })}>
          <summary><h2>Weights</h2><Sub>{nCh ? `${nCh} changed from the defaults` : "Defaults from settings.yaml"}</Sub></summary>
          <div className="params">
            <h3>Counter strength vs one hero</h3>
            {CB_W.map(([k, lab]) => <ParamField key={k} label={lab} step={0.1} value={M.par("w." + k)} def={cbDef(M.CB, "w." + k)} onChange={v => setP("w." + k, v)} />)}
            <h3>Scoring</h3>
            {CB_P.map(([k, lab, step]) => <ParamField key={k} label={lab} step={step} value={M.par(k)} def={cbDef(M.CB, k)} onChange={v => setP(k, v)} />)}
          </div>
          <div className="toolbar" style={{ marginTop: 10 }}><button className="btn" type="button" onClick={() => set({ cbP: {} })}>Reset weights</button></div>
          <Note>Score = Σ over enemies of (enemy weight × counter strength × timing; penalties × the share above) × team-stacking bonus × damage-type match, plus the item’s effect on your hero, divided by (cost / 3200)^(per-soul setting). Counter strength combines the Item counters tab’s signals for that hero, each scaled to its spread over all item × hero pairs and expressed in pp of win effect. Defaults live in settings.yaml (counterbuy); edits are remembered on this device.</Note>
        </details>
      </div>
      <Card title={`Recommended counterbuys${enemies.length ? ` (${st.cbSlots} slot${st.cbSlots > 1 ? "s" : ""})` : ""}`}
        why={!enemies.length ? "Pick at least one enemy hero above."
          : `Picked one at a time: after each pick, the enemies it covers count less, so the set spreads over the comp.${me != null ? ` Items in ${heroName(me)}’s core build are listed separately: they counter without an extra slot.` : ""}`}>
        {!!enemies.length && (
          <>
            <ol className="recs">
              {picks.length ? picks.map(r => (
                <li key={r.item_id}><b>{r.name}</b> <Sub>{shop(r.tier)} · {num(r.cost)} souls · score {pp(r.score)}{r.stack > 1 ? ` · stacks with teammates (+${Math.round((r.stack - 1) * 100)}%)` : ""}</Sub>
                  <br />Counters: {who(r)}
                  {!!r.fit && <><br /><Sub>Effect on {me != null ? heroName(me) : "the average hero"}: {pp(r.fit)}</Sub></>}</li>
              )) : <li className="sub">No item clearly counters this comp.</li>}
            </ol>
            {!!coreHits.length && (
              <Note>Already in {heroName(me)}’s core build and countering this comp: {coreHits.slice(0, 5).map((r, i) => <span key={r.item_id}>{i ? "; " : ""}<b>{r.name}</b> ({who(r)})</span>)}.</Note>
            )}
          </>
        )}
      </Card>
      <Card title="All items against this comp">
        <div className="toolbar"><ItemFilterBar tab="counterbuy" /></div>
        {!enemies.length ? <div className="empty">Pick the enemy heroes to rank counter items.</div> : (
          <DataTable rows={withTiers(withPer(scored.filter(keep), "e"), r => r.score)} sort="score" cols={[
            tierCol("score against this comp"),
            { key: "name", label: "Item", l: true, fmt: (v, r) => <>{v}{isCore(r.item_id) && <span className="chip">core</span>}
              {picks.some(p => p.item_id === r.item_id) && <span className="chip">pick</span>}
              {r.refresh && <span className="chip" title="Active timed debuff: a teammate using the same item only refreshes the timer (no team-stacking bonus)">refresh only</span>}</> },
            { key: "tier", label: "Shop", fmt: shop }, { key: "cost", label: "Cost", fmt: v => num(v) },
            { key: "score", label: "Score", fmt: pp, bar: true, tip: "Weighted counter strength over the comp (+ effect on your hero), per slot/soul" },
            { key: "comp", label: "Comp counter", fmt: pp, tip: "Σ enemy weight × counter strength (× stacking bonus)" },
            { key: "n_countered", label: "Countered", fmt: v => (v ? `${v}/${enemies.length}` : "–") },
            ...ew.map(t => ({ key: "e" + t.e, label: heroName(t.e), fmt: (v: number | null) => ppc(v), tip: `Counter strength vs ${heroName(t.e)} (weight ×${num(t.w, 2)})` })),
            { key: "fit", label: me != null ? `Effect on ${heroName(me)}` : "Effect", fmt: pp, tip: "The item’s own effect on your hero (Items tab); – = too few purchases on this hero" },
            { key: "buy_min", label: "Online", fmt: v => (v == null ? "–" : num(v, 0) + "m"), tip: "Typical purchase minute; counters that arrive after an enemy’s power spike are discounted" },
            { key: "mix", label: "Dmg-type ×", fmt: v => (v === 1 ? "–" : `×${num(v, 2)}`), tip: "Bullet / spirit defense items: scaled by how much of that damage type this comp deals" },
            { key: "stack", label: "Stacks", fmt: stackFmt }]} />
        )}
        <Note>Columns per enemy: counter strength against that hero (pp of win effect; – = too few purchases against them). Countered = enemies it counters by at least half a typical counter. Stacks = bonus for items whose effect stacks when teammates buy them too: Healbane (confirmed) and passive resist-shred items, headshot debuffs included (believed to stack); active timed debuffs only refresh when a teammate reuses them and get no bonus. Online = typical purchase minute: a counter bought after an enemy’s power spike (where its win rate is highest by match length) is worth less. Dmg-type × = bullet / spirit defense items scaled to the comp’s damage mix. Core items for your hero counter without using an extra slot.</Note>
      </Card>
      <Card title={`Best all-around counters to the meta (top ${metaH.length} picks)`}
        why={`The ${metaH.length} most-picked heroes in this scope, each weighted by its pick rate${me != null ? ` and by how hard it counters ${heroName(me)}` : ""}; same scoring as above.`}>
        <DataTable rows={withTiers(withPer(ms.filter(keep), "m"), r => r.score)} sort="score" height="420px" cols={[
          tierCol("score against the meta"), { key: "name", label: "Item", l: true }, { key: "tier", label: "Shop", fmt: shop },
          { key: "cost", label: "Cost", fmt: v => num(v) }, { key: "score", label: "Score", fmt: pp, bar: true },
          { key: "n_countered", label: "Countered", fmt: v => (v ? `${v}/${metaH.length}` : "–") },
          ...mt.map((t, i) => ({ key: "m" + t.e, label: heroName(t.e), fmt: (v: number | null) => ppc(v), tip: `${heroName(t.e)}: pick rate ${pct(metaH[i].pick_rate)}, weight ×${num(t.w, 2)}` })),
          { key: "stack", label: "Stacks", fmt: stackFmt }]} />
        <h3 className="subh">Top counters for each meta hero</h3>
        <div className="metagrid">
          {metaH.map(m => {
            const top = items.map(it => ({ it, c: M.pairs.get(it.item_id + "|" + m.hero_id)?.c })).filter((x): x is { it: typeof x.it; c: number } => x.c != null && x.c > 0)
              .map(x => ({ ...x, s: x.c / Math.pow(Math.max(1, x.it.cost) / 3200, a) })).sort((p, q) => q.s - p.s).slice(0, 3);
            return (
              <div key={m.hero_id} className="metacard"><b>{m.hero}</b> <Sub>{pct(m.pick_rate)} picked</Sub>
                <ol>{top.length ? top.map(x => <li key={x.it.item_id}>{x.it.name} <Sub>{shop(x.it.tier)} · {ppc(x.c)}</Sub></li>) : <li className="sub">–</li>}</ol>
              </div>
            );
          })}
        </div>
      </Card>
    </>
  );
}
