"use client";

import type { ReactNode } from "react";
import { ci, pct, pp, shop } from "../../_lib/format";
import type { Row } from "../../_lib/types";
import { useDash } from "../ctx";
import { DataTable } from "../DataTable";
import { Card, Note, Sub } from "../ui";

const DIRB: Record<string, ReactNode> = { 1: <span className="pos">Buff</span>, "-1": <span className="negv">Nerf</span>, 0: <Sub>–</Sub> };
type Change = { text: string; dir: number; ability?: string | null; date: string; general: boolean };

function Changes({ r }: { r: Row }) {
  if (!r.changes) return <Sub>no changes</Sub>;
  let list: Change[];
  try { list = JSON.parse(r.changes); } catch { return <>–</>; }
  return (
    <details className="chg">
      <summary>{list.length} line{list.length === 1 ? "" : "s"}</summary>
      <ul className="chl">
        {list.map((c, i) => (
          <li key={i} className={c.general ? "dg" : "d" + c.dir}>
            {c.dir > 0 ? "▲ " : c.dir < 0 ? "▼ " : ""}{c.ability && <><b>{c.ability}</b>: </>}{c.text}{c.general ? " (general note)" : ""}
          </li>
        ))}
      </ul>
    </details>
  );
}
const asExp = (v: number | null) => (v == null ? <Sub>–</Sub> : v ? <span className="pos">yes</span> : <span className="negv">no</span>);

export default function Patch() {
  const { meta, rows } = useDash();
  const P = meta.patch;
  if (!P)
    return <div className="card"><div className="empty">No earlier window is archived. Before switching to a new patch window, run <code>python -m dla.archive save --with-clean</code>.</div></div>;
  const hs = rows("patch_heroes").filter(r => r.n_changes > 0 || Math.abs(r.strength_delta ?? r.wr_delta ?? 0) > 0);
  const is = rows("patch_items").filter(r => r.n_changes > 0);
  return (
    <>
      <Card title={`From the ${P.prev_date} window to the ${P.cur_date} window`}
        why={`Each hero’s and item’s results in the previous patch window next to this one, with the changelog lines in between (${(P.changelogs as string[]).join(", ") || "none"}). Changelog direction is read from each line (“cooldown reduced” = buff, “damage reduced” = nerf; fixes and reworks count as neither), so read the lines. “As expected”: the change moved the way the changelog suggests (a change within one standard error counts as no move).`}>
        <Note>Both windows are analysed with the settings of their time unless the older one was re-run (<code>python -m dla.archive reanalyze {P.prev_date}</code>); the {P.prev_date} window counted matches with no known rank, so its levels differ.</Note>
      </Card>
      <Card title="Heroes">
        <DataTable rows={hs} sort="n_changes" height="min(70vh, 640px)" cols={[
          { key: "hero", label: "Hero", l: true }, { key: "expected", label: "Changelog", fmt: v => DIRB[v ?? 0] },
          { key: "strength_delta", label: "Strength Δ", bar: true, tip: "Change in the draft-model strength (log-odds)",
            fmt: (v, r) => (v == null ? "–" : <>{(v > 0 ? "+" : "") + v.toFixed(3)}{ci(r.strength_delta_se, 1, 3)}</>) },
          { key: "adj_wr_delta", label: "Adj. win rate", fmt: (v, r) => (r.adj_win_rate == null ? "–" : `${pct(r.adj_win_rate_prev)} → ${pct(r.adj_win_rate)}`) },
          { key: "wr_delta", label: "Win rate Δ", fmt: pp }, { key: "pick_delta", label: "Pick rate Δ", fmt: pp },
          { key: "as_expected", label: "As expected", fmt: asExp }, { key: "n_changes", label: "Changelog lines", l: true, fmt: (v, r) => <Changes r={r} /> }]} />
      </Card>
      <Card title="Items">
        <DataTable rows={is} sort="n_changes" height="min(70vh, 640px)" cols={[
          { key: "name", label: "Item", l: true }, { key: "tier", label: "Shop", fmt: shop },
          { key: "expected", label: "Changelog", fmt: v => DIRB[v ?? 0] },
          { key: "effect_delta", label: "Effect Δ", bar: true, fmt: (v, r) => (v == null ? "–" : <>{pp(v)}{ci(r.effect_delta_se)}</>) },
          { key: "effect", label: "Effect now", fmt: pp }, { key: "as_expected", label: "As expected", fmt: asExp },
          { key: "n_changes", label: "Changelog lines", l: true, fmt: (v, r) => <Changes r={r} /> }]} />
      </Card>
    </>
  );
}
