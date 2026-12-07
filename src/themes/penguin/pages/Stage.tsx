"use client";

import { PageLink } from "../nav";
import StageScene from "../scenes/StageScene";

/** The Town on the map: a play on the Fairy Fables stage (scenes/play.ts). */
export default function StagePage() {
  return (
    <section className="relative z-10 mx-auto max-w-[960px] px-2 pb-10 pt-6">
      <h1 className="sr-only">The stage</h1>
      <StageScene />
      <p className="pg-soft-shadow mt-4 text-center text-[13px] font-bold text-white">
        Now watching <i>The Princess Bride</i>. Stay for the whole show, replay
        a scene on the Switchbox 3000, or head back to the{" "}
        <PageLink page="map" className="underline">
          map
        </PageLink>
        .
      </p>
    </section>
  );
}
