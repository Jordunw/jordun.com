"use client";

import { useMemo } from "react";
import type { Content } from "@/content";
import MapScene from "../scenes/MapScene";
import { activePlaces } from "../scenes/places";

/** What Play Now opens: the island map, its places linking to the site's pages. */
export default function MapPage({ content }: { content: Content }) {
  const places = useMemo(() => activePlaces(content), [content]);
  return (
    <section className="relative z-10 mx-auto max-w-[960px] px-2 pb-10 pt-6">
      <h1 className="sr-only">Island map</h1>
      <MapScene places={places} />
      <p className="pg-soft-shadow mt-4 text-center text-[13px] font-bold text-white">Point at a place on the map to see where it takes you.</p>
    </section>
  );
}
