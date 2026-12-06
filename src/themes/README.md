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
- `penguin` (Club Penguin): the 2011 Club Penguin website. It has subpages at `/?page=about`, `experience`,
  `projects`, `contact`, `map` and `igloo`, which the server renders from the URL and the browser switches between
  without reloading (`src/themes/penguin/nav.tsx`). The home page scene (whose sky, with its passing hydro hopper,
  puffle and jetpack penguin, is also the backdrop of every other page), the map (Play Now) and the igloo are the
  original Flash movies, custom played.

### The penguin theme's Flash movies

The movies are in `assets/swf/`. `scripts/swf/convert.mjs` turns each one listed in `scripts/swf/movies.json` into
a JSON file in `public/penguin/`: every shape as SVG (drawn by [JPEXS FFDec](https://github.com/jindrapetrik/jpexs-decompiler),
and every clip's timeline. `src/themes/penguin/flash/player.ts` plays those as SVG clips with
their own playheads, masks, color transforms, filters, buttons, text fields. ActionScripts are ported by hand into its scene in `src/themes/penguin/scenes/`.

```
node scripts/swf/convert.mjs                     # convert every movie (set FFDEC to FFDec's folder; default E:/apps/ffdec)
node scripts/swf/convert.mjs --tree <file.swf>   # list a movie's named clips, to script them
python scripts/swf/snapshots.py http://localhost:3000   # redo the pictures shown while a scene loads
```

- Map places: `scenes/places.ts` lists them all; give one a `to` and a `label` and it becomes a link with a tooltip.
- Igloo furniture: add the furniture's SWF to `movies.json` (its symbol under `symbols`), convert, then add a kind to
  `FURNITURE` in `scenes/furniture.ts` (with a `setup` for what it does) and place it in `ROOM`.
- What the penguins on the home page say: `LINES` in `pages/Home.tsx`.
- Character art (the cards, badges and pages): full size in `assets/characters/`; `python scripts/characters.py`
  writes the web-sized copies in `public/penguin/characters/` that `art/Character.tsx` shows.
