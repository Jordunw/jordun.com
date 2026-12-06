import localFont from "next/font/local";

// Burbank Small Bold, CCFaceFront and CCComicrazy are the fonts embedded in the 2011 site's Flash movies (exported
// with FFDec; see scripts/swf). Bumbastika (pizzadude.dk, free for non-commercial use) is the logo's lettering.

/** Bold rounded sans: nav tabs, headings, card titles. */
export const burbank = localFont({
  src: "./fonts/burbank-small-bold.woff",
  weight: "700",
  variable: "--font-burbank",
  fallback: ["Arial Rounded MT Bold", "Verdana", "sans-serif"],
});

/** Comic-book italic caps: the Play Now button and the script-style section headings. */
export const faceFront = localFont({
  src: "./fonts/cc-face-front.woff",
  weight: "700",
  style: "italic",
  variable: "--font-facefront",
  fallback: ["Impact", "sans-serif"],
});

/** Hand-lettered comic font: the penguins' speech bubbles. */
export const comicrazy = localFont({
  src: "./fonts/cc-comicrazy.woff",
  variable: "--font-comicrazy",
  fallback: ["Comic Sans MS", "sans-serif"],
});

/** The logo lettering. */
export const bumbastika = localFont({
  src: "./fonts/bumbastika.woff",
  variable: "--font-bumbastika",
  fallback: ["Impact", "sans-serif"],
});

export const fontVariables = [burbank, faceFront, comicrazy, bumbastika].map((f) => f.variable).join(" ");
