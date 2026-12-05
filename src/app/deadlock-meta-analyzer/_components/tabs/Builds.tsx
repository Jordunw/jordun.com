"use client";

import { cbModel } from "../../_lib/counterbuy";
import { ci, num, pct, pp, ppc, shop } from "../../_lib/format";
import type { Row } from "../../_lib/types";
import { useDash } from "../ctx";
import { Card, HeroPick, Seg, Sub } from "../ui";
import { EnemyPicks, pickedEnemies } from "./Counterbuy";

type Pick = { it: number; c: number; at: number | undefined; out: Row | undefined };

export default function Builds() {
  const d = useDash();
  const { st, set, has, rows, rowsAll, heroName, firstHero } = d;
  if (!has("hero_builds"))
    return <div className="card"><div className="empty">No build data yet: run <code>python -m dla.analyze --only builds</code>.</div></div>;
  const h = st.bdHero ?? firstHero, hn = heroName(h);
  const enemies = pickedEnemies(st.cbEnemies);
  const arch = rows("hero_builds").filter(r => r.hero_id === h).sort((a, b) => b.share - a.share);
  const its = rows("hero_build_items").filter(r => r.hero_id === h);
  const sws = rows("hero_build_swaps").filter(r => r.hero_id === h);
  const ie = new Map(rowsAll("item_effects").map(r => [r.item_id, r]));
  const iname = (id: number) => ie.get(id)?.name ?? String(id);
  // counter value of each item against the picked enemies (positive part of the planner's pair strengths)
  const nSlots = enemies.length ? st.bdSlots : 0;
  let ctr: [number, number][] = [];
  if (nSlots) {
    const tot = new Map<number, number>();
    for (const [k, p] of cbModel(d).pairs) {
      const [it, e] = k.split("|").map(Number);
      if (enemies.includes(e) && p.c > 0) tot.set(it, (tot.get(it) || 0) + p.c);
    }
    ctr = [...tot.entries()].sort((a, b) => b[1] - a[1]);
  }
  const ctrNote = (p: Pick) => <Sub>(~{num(p.at, 0)} min, counter strength {ppc(p.c, 2)} pp)</Sub>;
  return (
    <>
      <div className="toolbar">
        <span className="lbl">Hero</span><HeroPick value={h} onChange={v => set({ bdHero: Number(v) })} /><span className="grow" />
        <span className="lbl">Counter slots</span>
        <Seg label="Counter slots" value={st.bdSlots} onChange={n => set({ bdSlots: n })} options={[0, 1, 2].map(n => [n, String(n)] as [number, string])} />
      </div>
      <Card title="Enemy team (optional)" why="Pick the enemies to splice counter items into each build at the minute they are usually bought, replacing the build’s weakest item of the same tier. Shared with the Counterbuy planner.">
        <EnemyPicks exclude={h} width="170px" />
      </Card>
      <Card title={`${hn} builds`}
        why="Archetypes found among winning players of the focus bracket (items bought in the first 30 minutes, by overlap); every player is assigned to the nearest one. Effect: the state-adjusted value of the build’s purchases against the hero’s average. Items listed are held by at least 40% of the archetype’s players, in buying order (median minute and souls at purchase). Swaps: items of the same shop tier and slot type that score better on this hero (its measured effect, the profile-predicted fit and item value), never against the measured effect; components of a later item are kept.">
        <div className="archs">
          {!arch.length ? <div className="empty">Too few players of {hn} for archetypes.</div> : arch.map(a => {
            const list = its.filter(r => r.archetype === a.archetype).sort((x, y) => x.order - y.order);
            const core = new Set(list.map(r => r.item_id));
            // counter slots: the best counters not already in the build, each replacing the build's lowest-scored item of its tier
            const picks: Pick[] = [], replaced = new Set<number>();
            for (const [it, c] of ctr) {
              if (picks.length >= nSlots) break;
              if (core.has(it)) continue;
              const tier = ie.get(it)?.tier;
              const out = list.filter(r => r.tier === tier && !r.component_of_core && !replaced.has(r.item_id)).sort((x, y) => (x.score ?? 0) - (y.score ?? 0))[0];
              picks.push({ it, c, at: ie.get(it)?.median_buy_min, out });
              if (out) replaced.add(out.item_id);
            }
            let ids: [number, number, string | null][] = [];
            try { ids = a.build_ids ? JSON.parse(a.build_ids) : []; } catch { /* none */ }
            return (
              <div key={a.archetype} className="metacard">
                <div><b>{a.name}</b></div>
                <div className="sub">{pct(a.share)} of {hn} players · effect {a.effect == null ? "–" : <>{pp(a.effect)}{ci(a.effect_se)}</>} · win rate {pct(a.raw_win_rate)}</div>
                {!!ids.length && <div className="sub">In-game builds used: {ids.map(([i, f, nm], k) => <span key={i}>{k ? ", " : ""}{nm && <b>{nm} </b>}#{i} ({pct(f)})</span>)}</div>}
                <ol className="bld">
                  {list.map(r => {
                    const sw = sws.filter(x => x.archetype === a.archetype && x.item_id === r.item_id).slice(0, 2);
                    const pk = picks.find(p => p.out && p.out.item_id === r.item_id);
                    return (
                      <li key={r.item_id} className={pk ? "out" : undefined}>
                        <b>{r.item}</b> <Sub>{shop(r.tier)} · {num(r.median_min, 0)} min · {num(r.median_souls)} souls · {pct(r.prevalence)} have it{r.component_of_core ? " · builds into a later item" : ""}</Sub>
                        {sw.map(x => (
                          <span key={x.alt_item_id ?? x.alt_item} className="swp">→ <b>{x.alt_item}</b> <Sub>score +{num(x.delta, 2)}: effect {pp(x.d_hero_effect)}, fit {pp(x.d_fit)}, ROI {x.d_roi == null ? "–" : (x.d_roi > 0 ? "+" : "") + num(x.d_roi, 2)}</Sub></span>
                        ))}
                        {pk && <span className="swp ctr">↳ counter slot: <b>{iname(pk.it)}</b> {ctrNote(pk)}</span>}
                      </li>
                    );
                  })}
                  {picks.filter(p => !p.out).map(p => <li key={"c" + p.it} className="ctr">+ counter slot: <b>{iname(p.it)}</b> {ctrNote(p)}</li>)}
                </ol>
              </div>
            );
          })}
        </div>
      </Card>
    </>
  );
}
