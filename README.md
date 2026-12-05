# Personal Portfolio Website

_Ignore the misleading url..._

Built with NextJS, styled with Tailwind. Hosted on Vercel.

Showcases my work experience, skills, contacts, and some personal info.

Please [email me](mailto:fwm27@drexel.edu) if you run into any issues!

## Deadlock Meta Analyzer

`/deadlock-meta-analyzer` (`src/app/deadlock-meta-analyzer`) is a client-side dashboard over the results of the
deadlock-analysis pipeline. Its data is static JSON in `public/data/deadlock-meta`, regenerated locally:

```
python -m dla.dashboard   # in deadlock-analysis: writes public/data/deadlock-meta and _lib/itemvalue.js here
```

then commit and push. `_lib/itemvalue.js` is a generated copy of the item-value engine; edit it in
deadlock-analysis (`dla/itemvalue.js`), not here.
