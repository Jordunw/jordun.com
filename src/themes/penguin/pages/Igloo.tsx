"use client";

import { PageLink } from "../nav";
import IglooScene from "../scenes/IglooScene";

/** The igloo on the map: a room to fill with furniture (scenes/furniture.ts). */
export default function IglooPage() {
  return (
    <section className="relative z-10 mx-auto max-w-[960px] px-2 pb-10 pt-6">
      <h1 className="sr-only">My igloo</h1>
      <IglooScene />
      <p className="pg-soft-shadow mt-4 text-center text-[13px] font-bold text-white">
        I&apos;m still decorating! Kick the ball around, or take the door back to the{" "}
        <PageLink page="map" className="underline">
          map
        </PageLink>
        .
      </p>
    </section>
  );
}
