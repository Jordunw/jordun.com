// The list of themes. Small and safe to import anywhere; each theme's components are loaded by ThemeRoot.tsx.
import type { Content } from "@/content";

export interface ThemeInfo {
  label: string;
  /** Leaves an unfinished theme out of the picker. It can still be viewed by setting the cookie by hand. */
  hidden?: boolean;
}

/** Every theme, in the order the picker lists them. */
export const THEMES = {
  classic: { label: "Classic" },
  penguin: { label: "Club Penguin" },
} satisfies Record<string, ThemeInfo>;

export type ThemeId = keyof typeof THEMES;

export const DEFAULT_THEME: ThemeId = "classic";
export const THEME_COOKIE = "theme";
/** How long the theme choice is kept, in seconds: a year. */
export const THEME_COOKIE_MAX_AGE = 31536000;

/** What every theme's root component receives. */
export interface ThemeProps {
  content: Content;
}

/** The theme a cookie value names, or the default when it names none. */
export function resolveTheme(value: string | undefined): ThemeId {
  return value !== undefined && Object.hasOwn(THEMES, value) ? (value as ThemeId) : DEFAULT_THEME;
}

/** The themes the picker offers. */
export const PICKABLE = (Object.entries(THEMES) as [ThemeId, ThemeInfo][]).filter(([, t]) => !t.hidden);
