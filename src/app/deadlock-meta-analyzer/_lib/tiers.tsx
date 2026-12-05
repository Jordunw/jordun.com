// Tiers S..F: a value's distance to the median of its population, in standard deviations.
import type { Row } from "./types";

export const TIER_LETTERS = ["F", "E", "D", "C", "B", "A", "S"];
const TIER_CUTS = [1.5, 0.9, 0.3, -0.3, -0.9, -1.5]; // z >= cut -> S, A, B, C (> -0.3), D, E, else F
export const CORE_T = 7; // a core item (bought by most of a hero's players): own badge, outside S..F

type Get = (r: Row) => number | null | undefined;

export function tierer(pop: Row[], get: Get): (x: number | null | undefined) => number | null {
  const v = pop.map(get).filter((x): x is number => x != null && isFinite(x)).sort((a, b) => a - b);
  if (v.length < 3) return () => null;
  const med = v[Math.floor(v.length / 2)], mean = v.reduce((a, b) => a + b, 0) / v.length;
  const sd = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / (v.length - 1)) || 1e-9;
  return x => {
    if (x == null || !isFinite(x)) return null;
    const z = (x - med) / sd;
    if (z >= TIER_CUTS[0]) return 6;
    if (z >= TIER_CUTS[1]) return 5;
    if (z >= TIER_CUTS[2]) return 4;
    if (z > TIER_CUTS[3]) return 3;
    if (z > TIER_CUTS[4]) return 2;
    if (z > TIER_CUTS[5]) return 1;
    return 0;
  };
}
// rows with _t (6 = S ... 0 = F), tiered against `pop` (defaults to the rows themselves)
export function withTiers(data: Row[], get: Get, pop: Row[] = data): Row[] {
  const t = tierer(pop, get);
  return data.map(r => ({ ...r, _t: t(get(r)) }));
}
// tiers among situational items only; core rows get CORE_T
export function withCoreTiers(data: Row[], get: Get): Row[] {
  const t = tierer(data.filter(r => !r.core), get);
  return data.map(r => ({ ...r, _t: r.core ? CORE_T : t(get(r)) }));
}

export function Badge({ t, coreRate }: { t: number | null | undefined; coreRate?: number }) {
  if (t == null) return <>–</>;
  if (t === CORE_T)
    return (
      <span className="tier core" title={`Core: bought by ≥${Math.round((coreRate ?? 0.5) * 100)}% of this hero’s players. Not ranked against situational items; see the on-time effect`}>
        CORE
      </span>
    );
  return <span className={`tier t${t}`} title={`Tier ${TIER_LETTERS[t]}`}>{TIER_LETTERS[t]}</span>;
}

export function TierLegend() {
  return (
    <span className="legend" title="Relative tiers: distance from the median of this view, in standard deviations">
      Tier {[6, 5, 4, 3, 2, 1, 0].map(t => <Badge key={t} t={t} />)}
    </span>
  );
}
