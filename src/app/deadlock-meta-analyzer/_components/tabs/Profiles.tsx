"use client";

import { num, pct } from "../../_lib/format";
import { useDash } from "../ctx";
import { DataTable } from "../DataTable";
import { Card } from "../ui";

export default function Profiles() {
  const { rows } = useDash();
  return (
    <Card title="Playstyle profiles" why="Observed behaviour (all in-scope matches) and static stats used to predict hero × item fits.">
      <DataTable rows={rows("hero_profiles")} sort="melee_kill_share" cols={[
        { key: "hero", label: "Hero", l: true }, { key: "melee_kill_share", label: "Melee kills", fmt: pct },
        { key: "bullet_kill_share", label: "Bullet kills", fmt: pct }, { key: "ability_kill_share", label: "Ability kills", fmt: pct },
        { key: "bullet_engage_dist_m", label: "Gun range m", fmt: v => num(v, 1) }, { key: "ability_engage_dist_m", label: "Ability range m", fmt: v => num(v, 1) },
        { key: "hit_rate", label: "Hit rate", fmt: pct }, { key: "crit_rate", label: "Headshot %", fmt: pct },
        { key: "parries_per_game", label: "Parries/g", fmt: v => num(v, 2) }, { key: "jungle_soul_share", label: "Jungle souls", fmt: pct },
        { key: "heavy_melee", label: "Heavy melee", fmt: v => num(v) }, { key: "heavy_melee_scaling", label: "Melee scale", fmt: v => num(v, 2) },
        { key: "weapon_dps", label: "Gun DPS", fmt: v => num(v, 1) }, { key: "kit_spirit_scaling", label: "Kit spirit scale", fmt: v => num(v, 2) }]} />
    </Card>
  );
}
