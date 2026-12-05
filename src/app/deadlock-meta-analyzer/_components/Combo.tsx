"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { wordMatch, words } from "../_lib/format";

export type Opt = { v: number | string; label: string; sep?: boolean };

// the label with the matched word starts in bold
function marked(label: string, qs: string[]): ReactNode {
  if (!qs.length) return label;
  const bold = new Array(label.length).fill(false);
  const low = label.toLowerCase();
  for (const t of qs)
    for (let i = 0; i + t.length <= low.length; i++)
      if ((i === 0 || !/[a-z0-9]/.test(low[i - 1])) && low.startsWith(t, i)) for (let k = 0; k < t.length; k++) bold[i + k] = true;
  const out: ReactNode[] = [];
  let i = 0;
  while (i < label.length) {
    let j = i;
    while (j < label.length && bold[j] === bold[i]) j++;
    out.push(bold[i] ? <b key={i}>{label.slice(i, j)}</b> : label.slice(i, j));
    i = j;
  }
  return out;
}

// Searchable dropdown: matches the start of any word of the label; arrows + Enter to pick. While open, the box
// is empty for typing and shows the current choice as its placeholder.
export function Combo({ options, value, onChange, width, label }: {
  options: Opt[]; value: number | string | null | undefined; onChange: (v: number | string) => void; width?: string; label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [hi, setHi] = useState(0);
  const inp = useRef<HTMLInputElement>(null);
  const ul = useRef<HTMLUListElement>(null);
  const listId = useId();
  const cur = options.find(o => String(o.v) === String(value ?? ""));
  const qs = words(text);
  const shown = options.filter(o => wordMatch(o.label, qs));

  useEffect(() => {
    if (open) ul.current?.querySelector(`li[data-i="${hi}"]`)?.scrollIntoView({ block: "nearest" });
  }, [hi, open]);

  const pick = (i: number) => {
    const o = shown[i];
    if (!o) return;
    setOpen(false);
    inp.current?.blur();
    onChange(o.v);
  };
  return (
    <div className="combo">
      <input ref={inp} type="text" role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={listId} aria-label={label || "Search"}
        autoComplete="off" spellCheck={false} style={width ? { width } : undefined}
        value={open ? text : cur?.label ?? ""} placeholder={open ? cur?.label : undefined}
        onFocus={() => {
          setText(""); setOpen(true);
          setHi(Math.max(0, options.findIndex(o => String(o.v) === String(value ?? ""))));
        }}
        onChange={e => { setText(e.target.value); setHi(0); }}
        onBlur={() => setOpen(false)}
        onKeyDown={e => {
          if (e.key === "ArrowDown") { setHi(h => Math.min(shown.length - 1, h + 1)); e.preventDefault(); }
          else if (e.key === "ArrowUp") { setHi(h => Math.max(0, h - 1)); e.preventDefault(); }
          else if (e.key === "Enter") { pick(hi); e.preventDefault(); }
          else if (e.key === "Escape") inp.current?.blur();
        }} />
      {open && (
        <ul ref={ul} id={listId} role="listbox" onMouseDown={e => {
          e.preventDefault();
          const li = (e.target as HTMLElement).closest("li[data-i]") as HTMLElement | null;
          if (li) pick(Number(li.dataset.i));
        }}>
          {shown.length ? shown.map((o, i) => (
            <li key={String(o.v)} role="option" data-i={i} aria-selected={i === hi} className={o.sep && !qs.length ? "sep" : undefined}>
              {marked(o.label, qs)}
            </li>
          )) : <li className="none">No match</li>}
        </ul>
      )}
    </div>
  );
}
