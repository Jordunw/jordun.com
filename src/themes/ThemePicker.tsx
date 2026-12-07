"use client";

import { useRouter } from "next/navigation";
import { PICKABLE, THEME_COOKIE, THEME_COOKIE_MAX_AGE, type ThemeId } from "./themes";

/** Switches theme: saves it in the cookie the home page reads, then re-renders the page without a full reload. */
export function useSetTheme() {
  const router = useRouter();
  return (id: ThemeId) => {
    document.cookie = `${THEME_COOKIE}=${id}; path=/; max-age=${THEME_COOKIE_MAX_AGE}; samesite=lax`;
    router.refresh();
  };
}

/** A plain theme dropdown. Themes can render it as is or build their own on useSetTheme. Renders nothing while
 *  there is only one theme to pick. */
export default function ThemePicker({ current, className }: { current: ThemeId; className?: string }) {
  const setTheme = useSetTheme();
  if (PICKABLE.length < 2) return null;
  return (
    <select
      aria-label="Theme"
      value={current}
      onChange={(e) => setTheme(e.target.value as ThemeId)}
      className={className}
    >
      {PICKABLE.map(([id, t]) => (
        <option key={id} value={id}>
          {t.label}
        </option>
      ))}
    </select>
  );
}
