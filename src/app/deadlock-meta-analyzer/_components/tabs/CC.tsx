"use client";

import type { ReactNode } from "react";
import { ci, num, pct, ratio, sgnc } from "../../_lib/format";
import { withTiers } from "../../_lib/tiers";
import type { Row } from "../../_lib/types";
import { useDash } from "../ctx";
import { DataTable, type Col } from "../DataTable";
import { Card, HeroPick, Note, tierCol } from "../ui";

// what each CC item does, for the hover text on the cards
const CC_FX: [string, (r: Row) => string][] = [
  ["slow", r => `${num(r.slow_pct)}% slow ${num(r.slow_s, 1)}s${r.slow_after ? ` (${num(r.slow_s - r.slow_after, 1)}s once free)` : ""}`],
  ["immobilize", r => `immobilize ${num(r.immobilize_s, 1)}s`], ["pull", () => "pulls to the centre"],
  ["movement_silence", r => `no movement abilities ${num(r.movement_silence_s, 1)}s`], ["disarm", r => `disarm ${num(r.disarm_s, 2)}s`],
  ["silence", r => `silence ${num(r.silence_s, 1)}s`], ["curse", r => `curse ${num(r.curse_s, 2)}s`],
  ["stun", r => `stun ${num(r.stun_s, 2)}s${r.stun_delay ? ` after ${num(r.stun_delay, 1)}s` : ""}${r.stun_at_stacks ? ` at ${num(r.stun_at_stacks)} stacks` : ""}`],
  ["freeze", r => `freeze ${num(r.freeze_s, 1)}s`], ["grounded", () => "grounds flyers"],
  ["stamina_block", r => `no stamina ${num(r.stamina_block_s, 1)}s`], ["stamina_regen_block", r => `no stamina regen ${num(r.stamina_regen_block_s, 1)}s`],
  ["buff_purge", () => "purges buffs"]];
const ccFx = (r: Row) => CC_FX.filter(([k]) => r[k] != null || r[k + "_pct"] != null || r[k + "_s"] != null).map(([, f]) => f(r)).join(" · ");

function CCCard({ title, head, text, items }: { title: string; head: ReactNode; text: ReactNode; items: Row[] }) {
  return (
    <div className="metacard">
      <div className="sub">{title}</div>
      <div className={`cchead${head ? "" : " none"}`}>{head || "None"}</div>
      <p>{text}</p>
      <div className="sub">{items.map((r, i) => <span key={r.name}>{i ? " · " : ""}<span title={ccFx(r)}>{r.name}</span></span>)}</div>
    </div>
  );
}

// a measured CC effect (fraction change, SE on the log scale): coloured for the side `good` (+1: more is good),
// ±95% interval, greyed when the interval includes no change
const ccEff = (key: string, label: string, good: number, tip?: string): Col => ({
  key, label, tip, bar: true,
  fmt: (v, r) => (v == null ? "–" : <>{sgnc(v, 1, good)}{ci(r[key + "_se"])}</>),
  dim: r => r[key] == null || (r[key + "_se"] != null && Math.abs(Math.log1p(r[key])) < 1.96 * r[key + "_se"]),
});

export default function CC() {
  const { st, set, rows, heroName, firstHero } = useDash();
  const h = st.ccHero ?? firstHero, hn = heroName(h);
  const cci = rows("cc_items"), has = (r: Row, s: string) => String(r.stops || "").split(", ").includes(s);
  const p = rows("hero_cc_profile").find(r => r.hero_id === h);
  const fx = rows("cc_channel_hero").filter(r => r.hero_id === h).map(r => ({ ...r, holds: r.counter ?? "–" }));
  const prov = withTiers(rows("cc_provocation").filter(r => r.enemy_hero === h), r => r.coef);
  const resp = rows("cc_counter_response").filter(r => r.hero_id === h).map(r => ({ ...r, all: Math.exp(r.coef_all_heroes) }));
  const hold = rows("hero_counter_holdings").filter(r => r.hero_id === h);
  const mins = [...new Set(hold.map(r => r.minute as number))].sort((a, b) => a - b);
  const byItem = new Map<string, Row>();
  for (const r of hold) { const o = byItem.get(r.item) || { item: r.item }; o["m" + r.minute] = r.share; byItem.set(r.item, o); }
  return (
    <>
      <div className="toolbar"><span className="lbl">Hero</span><HeroPick value={h} onChange={v => set({ ccHero: Number(v) })} /></div>
      <Card title={`What CC takes from ${hn}`} why={`What each kind of crowd control stops for ${hn}, from its kit at mid game (the Item value tab’s kit model). Hover an item for its effect.`}>
        <div className="ccfacts">
          {!p ? <p className="sub">No kit data for this hero.</p> : <>
            <CCCard title="Disarm" head={`${pct(p.primary_fire_share)} of its damage`} text="Its gun, and abilities that change its gun, stop. Other abilities and melee still work."
              items={cci.filter(r => r.disarm_s != null || r.curse_s != null)} />
            <CCCard title="Silence" head={`${pct(p.cast_ability_share)} of its damage`} text="Its cast abilities stop. Passives and active items still work (curse stops items too)."
              items={cci.filter(r => r.silence_s != null || r.curse_s != null)} />
            <CCCard title="Movement lock" head={p.movement_abilities}
              text={p.movement_abilities ? `${num(p.movement_casts_per_min, 1)} escape casts a minute${p.movement_value_hp ? `, about ${num(p.movement_value_hp)} HP of survival a fight` : ""}, unusable while locked. Movement items are locked too.`
                : "No movement abilities: only movement items (and stamina, for some) are locked."}
              items={cci.filter(r => has(r, "movement_abilities"))} />
            <CCCard title="Grounding" head={p.flying_abilities} text={p.flying_abilities ? "Being pulled to the ground ends the flight." : "Nothing to ground."}
              items={cci.filter(r => r.grounded)} />
            <CCCard title="Interrupt" head={p.channel_abilities}
              text={p.channel_abilities ? `Stuns and curse break the channel${p.ult_channel ? ", including its ultimate" : ""}. Silence, sleep and immobilize do not.` : "No channelled abilities to break."}
              items={cci.filter(r => r.interrupts)} />
            <CCCard title="Cleansable kit debuffs" head={p.dispellable_debuffs}
              text={`Debuffs from ${hn}’s kit that an enemy’s Dispel Magic clears. Divine Barrier also clears ultimate debuffs and curse, and can be cast on an ally.`}
              items={[{ name: "Dispel Magic" }, { name: "Divine Barrier" }]} />
          </>}
        </div>
      </Card>
      <Card title={`What enemy CC does to ${hn}`}
        why={`Change in ${hn}’s deaths, hero damage dealt and time to kill (first damage to death) in the 3–5 minutes after a stats tick (9 to 30 min) when at least one enemy holds the item, against the same game state, enemy heroes and ${hn}’s own kills and deaths so far with those souls spent on something else. “Holds” rows: the effect left while ${hn} holds a counter that answers the item. Grey = within noise. Pooled over all in-scope matches.`}>
        <DataTable key={h} rows={fx} sort="deaths" height="min(60vh, 520px)" cols={[{ key: "cc_item", label: "Enemy holds", l: true },
          { key: "holds", label: `${hn} holds`, l: true, tip: "A counter that answers the item, held by this hero; – = none of them" },
          ccEff("deaths", "Deaths", -1, "Change in this hero’s deaths per minute"),
          ccEff("damage", "Damage dealt", 1, "Change in this hero’s damage to enemy heroes per minute"),
          ccEff("ttk", "Time to kill", 1, "Change in the time from first damage to death when it dies (shorter = burst down faster)"),
          ccEff("deaths_cut", "Counter’s cut", -1, "How the counter changes the deaths effect (holds rows only)"),
          { key: "deaths_n", label: "Rows", fmt: v => num(v), tip: "Player-landmark rows facing the item (with the counter, for holds rows)" }]} />
        <Note>Small numbers are expected: an item a player holds is not used on every target in every fight, and a team that buys CC gives up the souls’ other uses. Win rate cannot show this at all (the counter-buy balance), so this is the closest measure of what the CC does to {hn}.</Note>
      </Card>
      <Card title={`What CC items do for ${hn}`}
        why={<>{hn} holding the item vs the same hero at the same game state with those souls spent elsewhere: its takedowns (kills + assists), damage dealt and deaths in the 3–5 minutes after a stats tick. Combos show here (a stun or pull the kit can follow up on); so does the risk of items that pull it into fights. Read it as the item <i>and the build that buys it</i>: a utility item usually comes with a support build, so lower damage and fewer deaths can be the build rather than the item. Grey = within noise.</>}>
        <DataTable key={h} rows={rows("cc_channel_holder").filter(r => r.hero_id === h)} sort="takedowns" height="min(60vh, 440px)" cols={[{ key: "cc_item", label: "Item", l: true },
          ccEff("takedowns", "Takedowns", 1, "Change in this hero’s kills + assists per minute while holding it"),
          ccEff("damage", "Damage dealt", 1), ccEff("deaths", "Deaths", -1, "Change in this hero’s own deaths while holding it (risk)"),
          { key: "takedowns_n", label: "Rows", fmt: v => num(v) }]} />
      </Card>
      <Card title={`What enemies buy against ${hn}`}
        why={`How much more often a player has bought each item by the landmark minute when ${hn} is on the enemy team, after the player’s own hero and bracket (logistic model). This is what players treat as a counter, and what ${hn} has to answer; it is not proof that it works. Pooled over all in-scope matches.`}>
        <DataTable key={h} rows={prov} sort="odds_ratio" height="min(60vh, 520px)" cols={[tierCol("pull on enemy purchases"),
          { key: "item", label: "Item", l: true }, { key: "landmark_min", label: "By", fmt: v => num(v) + "m" },
          { key: "base_rate", label: "Bought (all)", fmt: pct }, { key: "buy_rate_facing", label: `Bought vs ${hn}`, fmt: pct },
          { key: "odds_ratio", label: "Odds ×", fmt: ratio, bar: true, tip: "Odds of buying with this hero as an enemy, holding the buyer’s hero and bracket fixed" },
          { key: "extra_buyers", label: "Extra buyers", fmt: v => (v > 0 ? "+" : "") + num(v, 2), tip: "Expected extra players per enemy team who buy it because this hero is there" },
          { key: "n_facing", label: "Players", fmt: v => num(v) }]} />
      </Card>
      <div className="grid2">
        <Card title={`How ${hn} answers CC`}
          why={`For each enemy holding a CC item at a landmark minute, how much the chance that ${hn} buys a counter within the next 5 minutes rises (×1 = no response), against the all-hero response. Same enemy heroes compared, so it is the response to the item, not to the heroes who buy it. Pooled over all in-scope matches.`}>
          <DataTable key={h} rows={resp} sort="odds_ratio_per_holder" height="min(60vh, 520px)" cols={[{ key: "counter", label: "Counter", l: true }, { key: "cc_item", label: "Enemy holds", l: true },
            { key: "odds_ratio_per_holder", label: "Response ×", fmt: ratio, bar: true }, { key: "all", label: "All heroes ×", fmt: ratio },
            { key: "base_hazard", label: "Base / 5 min", fmt: pct }, { key: "exposed", label: "Rows", fmt: v => num(v) }]} />
        </Card>
        <Card title={`When ${hn} holds counters`} why={`Share of ${hn} players holding each counter at each minute (matches still running).`}>
          <DataTable key={h} rows={[...byItem.values()]} sort={"m" + (mins[mins.length - 1] ?? 30)} cols={[{ key: "item", label: "Counter", l: true },
            ...mins.map(m => ({ key: "m" + m, label: m + " min", fmt: pct }))]} />
        </Card>
      </div>
      <Card title="CC items in fights (all heroes)"
        why="For a player facing at least one enemy holder, as above, averaged over heroes by how often each faces it; coloured for the buyer’s team (green = good for whoever holds the item). Second holder: the extra when two or more enemies hold it. Lane opponent: the extra at 9 min when the holder is in the player’s lane. Holder / teammates: the holder’s own deaths and damage (self-risk, payoff) and its teammates’ deaths (peel).">
        <DataTable rows={rows("cc_channel_items")} sort="deaths_a" height="min(60vh, 560px)" cols={[{ key: "cc_item", label: "Item", l: true },
          ccEff("deaths_a", "Target deaths", 1), ccEff("deaths_b", "2nd holder", 1, "Extra change in target deaths when two or more enemies hold it"),
          ccEff("deaths_lane", "Lane opponent", 1, "Extra change in target deaths at 9 min when the holder is in the target’s lane"),
          ccEff("damage_a", "Target damage", -1), ccEff("ttk_a", "Target time to kill", -1),
          ccEff("takedowns_own", "Holder takedowns", 1, "The holder’s own kills + assists vs the same player without it (payoff)"),
          ccEff("deaths_own", "Holder deaths", -1, "The holder’s own deaths vs the same player without it (self-risk)"),
          ccEff("deaths_ally", "Teammate deaths", -1, "Its teammates’ deaths (peel)"),
          { key: "a_n", label: "Rows", fmt: v => num(v) }]} />
      </Card>
      <Card title="Counters against CC (all heroes)"
        why="How a counter changes a CC item’s effect on the player holding it (coloured for that player: green = the counter helps), the effect left, and what a second enemy holder adds against it (one Dispel answers one Slowing Hex at a time). Only the pairs where the counter answers the item (cc_rules.yaml).">
        <DataTable rows={rows("cc_channel_counters")} sort="n" height="min(60vh, 520px)" cols={[{ key: "cc_item", label: "Item", l: true }, { key: "counter", label: "Counter", l: true },
          ccEff("deaths_cut", "Deaths effect change", -1, "Change in the item’s effect on the deaths of a player who holds the counter"),
          { key: "deaths_with", label: "Deaths left", fmt: v => sgnc(v, 1, -1), tip: "The item’s effect on deaths of a player who holds the counter" },
          { key: "deaths_second_with", label: "2nd holder vs it", fmt: v => sgnc(v, 1, -1), tip: "What a second enemy holder adds to deaths of a player who holds the counter" },
          ccEff("damage_cut", "Damage effect change", 1), { key: "n", label: "Rows", fmt: v => num(v) }]} />
      </Card>
    </>
  );
}
