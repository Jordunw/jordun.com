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
- `penguin` (Penguin Island): the 2011 Club Penguin website. It has subpages at `/?page=about`, `experience`,
  `projects`, `contact`, `map` and `igloo`, which the server renders from the URL and the browser switches between
  without reloading (`src/themes/penguin/nav.tsx`). The home page scene (whose sky, with its passing hydro hopper,
  puffle and jetpack penguin, is also the backdrop of every other page), the map (Play Now) and the igloo are the
  original Flash movies, played by a small player of our own (below); the header's Play Now button is drawn from
  the original too, and the fonts are the ones the movies embedded. The cards' penguins (`art/Penguin.tsx`) are
  original drawings.

### The penguin theme's Flash movies

The movies are in `assets/swf/`. `scripts/swf/convert.mjs` turns each one listed in `scripts/swf/movies.json` into
a JSON file in `public/penguin/`: every shape as SVG (drawn by [JPEXS FFDec](https://github.com/jindrapetrik/jpexs-decompiler),
which needs Java) and every clip's timeline. `src/themes/penguin/flash/player.ts` plays those as SVG: clips with
their own playheads, masks, color transforms, filters, buttons, text fields. What a movie's ActionScript did is
ported by hand into its scene in `src/themes/penguin/scenes/`.

```
node scripts/swf/convert.mjs                     # convert every movie (set FFDEC to FFDec's folder; default E:/apps/ffdec)
node scripts/swf/convert.mjs --tree <file.swf>   # list a movie's named clips, to script them
python scripts/swf/snapshots.py http://localhost:3000   # redo the pictures shown while a scene loads
```

- Map places: `scenes/places.ts` lists them all; give one a `to` and a `label` and it becomes a link with a tooltip.
- Igloo furniture: add the furniture's SWF to `movies.json` (its symbol under `symbols`), convert, then add a kind to
  `FURNITURE` in `scenes/furniture.ts` (with a `setup` for what it does) and place it in `ROOM`.
- What the penguins on the home page say: `LINES` in `pages/Home.tsx`.

## Deadlock Meta Analyzer

`/deadlock-meta-analyzer` (`src/app/deadlock-meta-analyzer`) is a client-side dashboard over the results of the
deadlock-analysis pipeline. Its data is static JSON in `public/data/deadlock-meta`, regenerated locally:

```
python -m dla.dashboard   # in deadlock-analysis: writes public/data/deadlock-meta and _lib/itemvalue.js here
```

then commit and push. `_lib/itemvalue.js` is a generated copy of the item-value engine; edit it in
deadlock-analysis (`dla/itemvalue.js`), not here.
