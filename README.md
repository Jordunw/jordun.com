# Personal Portfolio Website

_Ignore the misleading url..._

Built with NextJS, styled with Tailwind. Hosted on Vercel.

Showcases my work experience, skills, contacts, and some personal info.

Please [email me](mailto:fwm27@drexel.edu) if you run into any issues!

## Themes

The home page comes in themes that each have their own layout, not only their own colors.

- `src/content.ts` holds everything the site says: about text, jobs, projects, links. Edit content there; every
  theme reads it.
- `src/themes/<theme>/index.tsx` is a theme: a component that takes `{ content }` and draws the whole page,
  frame included, with its own CSS and fonts in the same folder.
- The visitor's choice is the `theme` cookie. `src/app/page.tsx` reads it on the server, so the page arrives
  already in that theme. `useSetTheme` / `ThemePicker` (`src/themes/ThemePicker.tsx`) change it.
- Each theme is a separate chunk, so a visitor downloads only the theme they are looking at.

To add a theme: create its folder, add it to `THEMES` in `src/themes/themes.ts` (with `hidden: true` while
unfinished; view it meanwhile with `document.cookie = "theme=<id>; path=/"` in the browser console), and to
`THEME_COMPONENTS` in `src/themes/ThemeRoot.tsx`.

The Deadlock dashboard and the 404 page always use the classic theme's frame (`src/themes/classic/Chrome.tsx`).

The themes:

- `classic`: the default.
- `penguin` (Penguin Island): a homage to 2011-era kids' game websites. It has subpages at `/?page=about`,
  `experience`, `projects` and `contact`, which the server renders from the URL and the browser switches between
  without reloading (`src/themes/penguin/nav.tsx`). All its art is original SVG in `src/themes/penguin/art/`;
  one `Penguin` component draws every character.

## Deadlock Meta Analyzer

`/deadlock-meta-analyzer` (`src/app/deadlock-meta-analyzer`) is a client-side dashboard over the results of the
deadlock-analysis pipeline. Its data is static JSON in `public/data/deadlock-meta`, regenerated locally:

```
python -m dla.dashboard   # in deadlock-analysis: writes public/data/deadlock-meta and _lib/itemvalue.js here
```

then commit and push. `_lib/itemvalue.js` is a generated copy of the item-value engine; edit it in
deadlock-analysis (`dla/itemvalue.js`), not here.
