"use client";

import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { num } from "../_lib/format";
import type { Row, V } from "../_lib/types";
import { useDash } from "./ctx";

export type Col = {
  key: string;
  label: string;
  l?: boolean;                               // left-aligned
  tip?: string;
  fmt?: (v: V, r: Row) => ReactNode;
  bar?: boolean;                             // diverging bar in front of the value
  dim?: (r: Row) => boolean;                 // greyed cell (e.g. within noise)
};

function DivBar({ v, maxAbs }: { v: number | null | undefined; maxAbs: number }) {
  const w = maxAbs > 0 ? Math.min(40, (Math.abs(v ?? 0) / maxAbs) * 40) : 0;
  return (
    <span className="bar">
      <span className="n" style={{ width: (v ?? 0) < 0 ? w : 0 }} />
      <span className="p" style={{ width: (v ?? 0) > 0 ? w : 0 }} />
    </span>
  );
}

// Sortable table that scrolls inside its card with a sticky header row.
export function DataTable({ rows, cols, sort, desc = true, height, limit = 1000 }: {
  rows: Row[]; cols: Col[]; sort?: string; desc?: boolean; height?: string; limit?: number;
}) {
  const { st } = useDash();
  const [s, setS] = useState({ key: sort, desc });
  const maxAbs = useMemo(() => {
    const m: Record<string, number> = {};
    for (const c of cols) if (c.bar) m[c.key] = Math.max(1e-9, ...rows.map(r => Math.abs(r[c.key] ?? 0)));
    return m;
  }, [rows, cols]);
  const sorted = useMemo(() => {
    if (!s.key) return rows;
    const k = s.key;
    return [...rows].sort((a, b) => {
      const x = a[k], y = b[k];
      if (x == null && y == null) return 0;
      if (x == null) return 1;
      if (y == null) return -1;
      return (typeof x === "string" ? x.localeCompare(y) : x - y) * (s.desc ? -1 : 1);
    });
  }, [rows, s]);
  const shown = sorted.length > limit ? sorted.slice(0, limit) : sorted;
  if (!shown.length)
    return <div className="empty">No rows in this scope{st.hideLow ? " (try showing low-sample rows)" : ""}.</div>;
  const style = height ? ({ "--tbl-h": height } as CSSProperties) : undefined;
  return (
    <>
      <div className="tbl" style={style}>
        <table>
          <thead>
            <tr>
              {cols.map(c => (
                <th key={c.key} className={`${c.l ? "l" : ""} ${s.key === c.key ? "sorted" : ""}`} title={c.tip}
                    onClick={() => setS(o => (o.key === c.key ? { key: c.key, desc: !o.desc } : { key: c.key, desc: true }))}>
                  {c.label}{s.key === c.key ? (s.desc ? " ↓" : " ↑") : ""}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={i}>
                {cols.map(c => {
                  const v = r[c.key];
                  const body = c.fmt ? c.fmt(v, r) : v == null ? "" : String(v);
                  return (
                    <td key={c.key} className={`${c.l ? "l" : ""} ${c.dim && c.dim(r) ? "dim" : ""}`}>
                      {c.bar && <DivBar v={v} maxAbs={maxAbs[c.key]} />}{body}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="rowcount">
        {num(shown.length)} row{shown.length === 1 ? "" : "s"}{sorted.length > shown.length ? ` of ${num(sorted.length)}` : ""}
      </div>
    </>
  );
}
