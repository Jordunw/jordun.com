"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { ThemeId, ThemeProps } from "./themes";

// Each theme is its own chunk, downloaded only when it is the one rendered, so a visitor gets one theme's code,
// styles and assets, not every theme's. This has to be a client component: next/dynamic called from a server
// component does not split client components (Next 15.1).
const THEME_COMPONENTS = {
  classic: dynamic(() => import("./classic")),
  penguin: dynamic(() => import("./penguin")),
} satisfies Record<ThemeId, ComponentType<ThemeProps>>;

/** Renders the given theme. */
export default function ThemeRoot({ theme, content }: ThemeProps & { theme: ThemeId }) {
  const Site = THEME_COMPONENTS[theme];
  return <Site content={content} />;
}
