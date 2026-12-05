// Counterbuy model: counter strength of each item against each enemy hero (from the Item counters signals),
// enemy weights from hero matchups, power-spike timing, the comp's damage mix, and the item score.
import type { Dash } from "../_components/ctx";
import type { Row, V } from "./types";

export const CB_W: [string, string][] = [["delta", "Extra win effect when the hero is an enemy"], ["kill_odds", "Kill share against the hero"],
  ["protection", "Protection from the hero"], ["enemy_dmg", "Hero’s damage drops after the purchase"],
  ["enemy_heal", "Hero’s healing drops after the purchase"], ["dmg_taken", "Your damage taken from the hero drops"],
  ["ttk_survive", "Holders take longer to die to the hero"], ["ttk_kill", "Holders kill the hero faster"]];
export const CB_P: [string, string, number][] = [["threat_per_sd", "Extra weight per SD an enemy counters your hero", 0.1],
  ["damage_mix_weight", "Damage-type match of bullet / spirit defense items", 0.1],
  ["timing_tau_min", "Minutes late before a counter loses half its value", 1],
  ["negative_factor", "Share of an item’s penalty vs an enemy that counts", 0.1],
  ["fit_weight", "Weight of the item’s own effect on your hero", 0.25],
  ["soul_vs_slot", "Value per slot (0) ↔ per soul (1)", 0.1]];

export type Pair = { c: number; parts: Record<string, number>; n: number };
export type Enemy = { e: number; matchup: number | null; threat: number; w: number };
export type Item = { item_id: number; name: string; slot?: string; tier: number; cost: number; effect?: number; buy_min?: number };
export type Scored = Item & {
  per: Record<number, number | null>; late: Record<number, number>; comp: number; stack: number; mix: number;
  fit: number | null; n_countered: number; refresh: boolean; score: number;
};

export const cbDef = (CB: V, k: string): number => (k.startsWith("w.") ? (CB.weights || {})[k.slice(2)] ?? 0 : CB[k] ?? 0);

const neg = (v: number | null | undefined) => (v == null || !isFinite(v) ? null : -v);
const GET: Record<string, (r: Row) => number | null | undefined> = {
  delta: r => r.delta_shrunk, kill_odds: r => r.off_lor, protection: r => neg(r.def_lor),
  enemy_dmg: r => neg(r.e_dmg_pct), enemy_heal: r => neg(r.e_heal_pct), dmg_taken: r => neg(r.taken_delta_pct),
  ttk_survive: r => r.dttk, ttk_kill: r => neg(r.ottk),
};

// counter strength per item x enemy in pp of win effect: each signal scaled to its spread over all pairs
// (not centred, so 0 stays "no effect"), weighted, summed. Memoised per scope + weights.
let memo: { key: string | null; pairs: Map<string, Pair>; unit: number; strong: number } = { key: null, pairs: new Map(), unit: 1, strong: 1 };
function cbPairs(rows: Row[], W: Record<string, number>, key: string) {
  if (memo.key === key) return memo;
  const sd: Record<string, number> = {};
  for (const k in GET) {
    const v = rows.map(GET[k]).filter((x): x is number => x != null && isFinite(x));
    sd[k] = Math.sqrt(v.reduce((a, x) => a + x * x, 0) / Math.max(1, v.length)) || 1;
  }
  const pairs = new Map<string, Pair>();
  for (const r of rows) {
    let z = 0;
    const parts: Record<string, number> = {};
    for (const k in GET) {
      const v = GET[k](r);
      if (v == null || !isFinite(v) || !W[k]) continue;
      const p = (W[k] * v) / sd[k];
      parts[k] = p * sd.delta;
      z += p;
    }
    pairs.set(r.item_id + "|" + r.enemy_hero, { c: z * sd.delta, parts, n: r.n });
  }
  const pos = [...pairs.values()].map(p => p.c).filter(c => c > 0).sort((a, b) => a - b);
  const strong = pos[Math.floor(pos.length * 0.9)] || sd.delta; // a "strong" counter (90th percentile)
  return (memo = { key, pairs, unit: sd.delta, strong });
}

// each hero's power spike: the match length where its win rate is highest relative to other heroes
const BUCKETS: [string, number][] = [["wr_<25m", 20], ["wr_25-35m", 30], ["wr_35-45m", 40], ["wr_45m+", 50]];
function cbSpikes(hs: Row[]): Map<number, number> {
  const avg: Record<string, number> = {};
  for (const [k] of BUCKETS) {
    const v = hs.map(r => r[k]).filter(x => x != null);
    avg[k] = v.reduce((a, x) => a + x, 0) / Math.max(1, v.length);
  }
  return new Map(hs.map(r => {
    const rel = BUCKETS.map(([k, m]) => [r[k] != null ? r[k] - avg[k] : null, m] as [number | null, number]).filter((x): x is [number, number] => x[0] != null);
    if (!rel.length) return [r.hero_id, 32];
    const lo = Math.min(...rel.map(([v]) => v));
    const ws = rel.map(([v, m]) => [v - lo + 1e-4, m]), sw = ws.reduce((a, [w]) => a + w, 0);
    return [r.hero_id, ws.reduce((a, [w, m]) => a + w * m, 0) / sw];
  }));
}

export function cbModel(d: Dash) {
  const CB = d.meta.counterbuy || {};
  const par = (k: string): number => d.st.cbP[k] ?? cbDef(CB, k);
  const W = Object.fromEntries(CB_W.map(([k]) => [k, par("w." + k)]));
  const { pairs, unit, strong } = cbPairs(d.inScope("item_counters"), W, d.scope + d.st.hideLow + JSON.stringify(W));
  const spikes = cbSpikes(d.inScope("hero_stats"));

  // how much each enemy counters `me` (win-effect points; negative = bad for you) and the weight that gives it
  const threats = (me: number | null, enemies: number[]): Enemy[] => {
    const hc = d.inScope("hero_counters");
    const sdM = Math.sqrt(hc.reduce((a, r) => a + (r.effect_shrunk || 0) ** 2, 0) / Math.max(1, hc.length)) || 1;
    const mine = new Map(hc.filter(r => r.hero_a === me).map(r => [r.hero_b, r.effect_shrunk as number]));
    return enemies.map(e => {
      const m = me != null ? mine.get(e) : undefined;
      const threat = m != null ? Math.max(0, -m / sdM) : 0;
      return { e, matchup: m ?? null, threat, w: 1 + par("threat_per_sd") * threat };
    });
  };
  // share of an enemy comp's damage that is spirit (ability) damage, weighted like the enemies, vs an average hero
  const mix = (ew: Enemy[]) => {
    const prof = new Map(d.rows("hero_profiles").map(r => [r.hero_id, r.ability_damage_share as number | null]));
    const all = [...prof.values()].filter((x): x is number => x != null), avg = all.reduce((a, x) => a + x, 0) / Math.max(1, all.length);
    let s = 0, sw = 0;
    for (const { e, w } of ew) {
      const v = prof.get(e);
      if (v != null) { s += w * v; sw += w; }
    }
    return { comp: sw ? s / sw : avg, avg };
  };
  const mixMult = (m: { comp: number; avg: number }, mw: number) => {
    const sp = Math.min(1.8, Math.max(0.5, 1 + (mw * (m.comp - m.avg)) / m.avg));
    const bu = Math.min(1.8, Math.max(0.5, 1 + (mw * (m.avg - m.comp)) / (1 - m.avg)));
    return { spirit: sp, bullet: bu };
  };
  // score items against weighted enemies; need = remaining need per enemy (for the greedy set)
  const score = (items: Item[], ew: Enemy[], fitOf: (id: number) => number | null, need?: Map<number, number>): Scored[] => {
    const ng = par("negative_factor"), fw = par("fit_weight"), a = par("soul_vs_slot");
    const tau = Math.max(0.1, par("timing_tau_min"));
    const mm = mixMult(mix(ew), par("damage_mix_weight")), def = CB.defense || {};
    const typeMult = (id: number) => {
      const t = def[String(id)];
      return !t || t === "both" ? 1 : t === "spirit" ? mm.spirit : mm.bullet;
    };
    return items.map(it => {
      let comp = 0, nCount = 0;
      const per: Record<number, number | null> = {}, late: Record<number, number> = {};
      for (const { e, w } of ew) {
        const p = pairs.get(it.item_id + "|" + e), c = p ? p.c : 0;
        const spike = spikes.get(e) ?? 32, behind = Math.max(0, (it.buy_min ?? spike) - spike);
        const tf = 1 / (1 + behind / tau); // a counter that arrives after the enemy's spike is worth less
        per[e] = p ? c : null;
        late[e] = tf;
        comp += w * (need ? need.get(e) ?? 1 : 1) * tf * (c >= 0 ? c : ng * c);
        if (c > 0.5 * unit) nCount++;
      }
      const stack = 1 + ((CB.team_stacking || {})[String(it.item_id)] || 0), tm = typeMult(it.item_id);
      const fitRaw = fitOf(it.item_id), fit = fitRaw ?? 0, costF = Math.pow(Math.max(1, it.cost) / 3200, a);
      return { ...it, per, late, comp: comp * stack * tm, stack, mix: tm, fit: fitRaw, n_countered: nCount,
        refresh: (CB.refresh_only || []).includes(String(it.item_id)), score: (comp * stack * tm + fw * fit) / costF };
    });
  };
  return { CB, par, pairs, unit, strong, spikes, threats, mix, mixMult, score };
}
