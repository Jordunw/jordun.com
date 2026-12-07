"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";

// The theme is laid out for a 1024 x 768 window, like the 2011 site. On a bigger window the whole page is zoomed
// (CSS `zoom` on .theme-penguin, from the --pg-zoom variable) so it fills the window as it filled one of those:
// by whichever of width and height runs out first, at least 1x, and at most 2x. 2x is as far as the art holds
// up: everything is vector but the character pictures, which are drawn at up to 240 pixels tall from 480-pixel
// files (960 on high-density screens). The footer's monitor badge switches to the original size and back; the
// choice is kept in localStorage.

export const BASE_WIDTH = 1024;
export const BASE_HEIGHT = 768;
export const MAX_ZOOM = 2;
const ZOOM_PRECISION = 800;
const KEY = "pg-size";
const STYLE_ID = "pg-zoom";

/**
 * The same as apply(compute()), as an inline script: it runs while the page is parsed, so the theme is zoomed
 * before it is first painted. Sets the variable from a <style> in <head>, which hydration leaves alone.
 */
export const ZOOM_SCRIPT = `(function(){try{var o=localStorage.getItem("${KEY}")==="original";var z=o?1:Math.round(Math.max(1,Math.min(${MAX_ZOOM},innerWidth/${BASE_WIDTH},innerHeight/${BASE_HEIGHT}))*1000)/1000;var s=document.getElementById("${STYLE_ID}");if(!s){s=document.createElement("style");s.id="${STYLE_ID}";document.head.appendChild(s)}s.textContent=":root{--pg-zoom:"+z+"}"}catch(e){}})()`;

export interface Zoom {
  /** The zoom in use. */
  zoom: number;
  /** The visitor chose the original 1024 x 768 size. */
  original: boolean;
}

const SERVER: Zoom = { zoom: 1, original: false };
let current: Zoom = SERVER;
/** The choice made on this page, which wins over the stored one (storage may be unavailable). */
let chosen: boolean | null = null;
const listeners = new Set<() => void>();

function readOriginal() {
  if (chosen !== null) return chosen;
  try {
    return localStorage.getItem(KEY) === "original";
  } catch {
    return false;
  }
}

function compute(): Zoom {
  const original = readOriginal();
  const fit = Math.max(1, Math.min(MAX_ZOOM, window.innerWidth / BASE_WIDTH, window.innerHeight / BASE_HEIGHT));
  return { original, zoom: original ? 1 : Math.round(fit * ZOOM_PRECISION) / 1000 };
}

function apply() {
  const next = compute();
  let style = document.getElementById(STYLE_ID);
  if (!style) {
    style = document.createElement("style");
    style.id = STYLE_ID;
    document.head.appendChild(style);
  }
  style.textContent = `:root{--pg-zoom:${next.zoom}}`;
  if (next.zoom !== current.zoom || next.original !== current.original) {
    current = next;
    listeners.forEach((f) => f());
  }
}

/** Show the page at its original size, or fitted to the window. */
export function setOriginal(original: boolean) {
  chosen = original;
  try {
    if (original) localStorage.setItem(KEY, "original");
    else localStorage.removeItem(KEY);
  } catch {
    // storage unavailable (private mode): the choice lasts until the page is left
  }
  apply();
}

/** Keep the zoom fitted to the window while the theme is shown. Call once, from the theme's root. */
export function useZoomFit() {
  useLayoutEffect(() => {
    apply();
    window.addEventListener("resize", apply);
    return () => {
      window.removeEventListener("resize", apply);
      document.getElementById(STYLE_ID)?.remove();
    };
  }, []);
}

/** The zoom in use, for display. */
export function useZoom(): Zoom {
  return useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => void listeners.delete(f);
    },
    () => current,
    () => SERVER,
  );
}
