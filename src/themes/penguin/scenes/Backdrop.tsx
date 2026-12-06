"use client";

import Image from "next/image";
import FlashStage, { type SceneContext } from "../flash/FlashStage";
import type { Clip } from "../flash/player";
import { flyers } from "./flyers";
import { SCENE_H, SCENE_W } from "./HomeScene";

// Behind every page but the home page: the home scene's sky, clouds and sea without the island, and its visitors
// (the hydro hopper, the green puffle, the jetpack penguin) still coming by. public/penguin/backdrop.json is cut
// from the homepage movie with just those parts (see scripts/swf/movies.json).

function build({ stage, movies: [movie], reducedMotion }: SceneContext) {
  const bg = stage.root.addChild(stage.create(movie, "MainBackground"));
  bg.x = SCENE_W / 2;
  // stands in for the island: the visitors' positions are relative to it, and they pass behind where it would be
  const sky = stage.root.addChild(stage.group());
  sky.x = SCENE_W / 2;
  const hopper = sky.addChild(stage.create<Clip>(movie, "HydroHopper"));
  const jet = sky.addChild(stage.create<Clip>(movie, "JetpackPenguin"));
  const puffle = sky.addChild(stage.create<Clip>(movie, "GreenPuffleGraphic"));
  hopper.name = "hydroHopper";
  jet.name = "jetpackPenguin";
  puffle.name = "greenpuffle";
  return flyers(stage, movie, { hopper, puffle, jet }, reducedMotion);
}

/** Laid under a page's content, from the top of <main>; it stays put while the visitor moves between pages. */
export default function Backdrop() {
  return (
    <div className="pg-hero pg-backdrop absolute inset-x-0 top-0 overflow-hidden">
      <div className="pg-scene absolute left-1/2 top-0 h-full -translate-x-1/2">
        <FlashStage
          movies={["/penguin/backdrop.json"]}
          setup={build}
          viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
          className="absolute inset-0"
          svgClassName="absolute inset-0 h-full w-full"
          fallback={<Image src="/penguin/backdrop.webp" alt="" fill unoptimized sizes="2560px" />}
        />
      </div>
    </div>
  );
}
