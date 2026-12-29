# Strobe

A physics toy box for AP Physics 1, built to grow into Physics 2 and C. You launch, drop and spin things in a 3D photo studio. Everything that moves leaves a trail of copies at equal time steps, like a strobe photograph, so you can see the physics in the spacing.

![The unit map: eight rolls of colored paper, each with a small physics toy](docs/images/map.jpg)

![A level: two launch angles landing in the same cup](docs/images/level.jpg)

## What works now

| Course | Units mapped | Playable |
| --- | --- | --- |
| Physics 1 | 8 | Two ways there (projectiles), All the way around (energy and circular motion) |
| Physics 2 | 7 | None yet |
| Physics C: Mechanics | 7 | The same two levels, with calculus notes |
| Physics C: E&M | 6 | None yet |

Every other level on the map is a title plus a one-line idea in `src/courses/`, ready to build.

## Run it

Needs Node 22.19 or newer.

```bash
npm install
```

```bash
npm run dev
```

`npm run check` runs the type check, tests, production build and a scan for keys and private details. CI runs the same thing.

## Host it on Cloudflare

It is a static site on Cloudflare Workers, with no server code. `wrangler.jsonc` has all the settings.

**From GitHub (deploys on every push).** In the Cloudflare dashboard, open Workers & Pages, create an application, and import the repository. Set the build command to `npm run build` and the deploy command to `npx wrangler deploy`. The Worker's name has to match `name` in `wrangler.jsonc`.

**From your computer.** `npx wrangler login --use-keyring` once, then `npm run deploy`. It runs every check first and stops if one fails.

## Keeping it safe

- **Nothing secret belongs in this project.** The game needs no API key. Anything in `src/` or `public/` is sent to every player, so a key placed there is public, even while the repo is private.
- `npm run secrets` looks for keys, password files and personal paths in the repo and the built site. It runs before every deploy and in CI. It knows common key formats, not every possible secret.
- `public/_headers` tells browsers to run only the site's own code, contact no other site, and refuse to be embedded in another page.
- If a level ever needs a secret, put it on the server with `npx wrangler secret put NAME` and read it from a Worker, never from the page.

## Where things are

```
src/
  courses/   Units, exam weights and level lists for each course. Plain data.
  levels/    One file per level, plus catalogue.ts, which lists them all.
  physics/   Motion with no graphics in it. Tested against textbook results.
  stage/     The 3D studio: renderer, camera, lights, props, strobe trail, toys.
  screens/   The unit map and the level screen.
  ui/        Sliders, notes and a small element helper.
  styles/    CSS, and papers.ts for the unit colors.
```

- [Adding a level](docs/adding-a-level.md)
- [Design rules](docs/design.md): how it stays between a game and a lesson, and how the 3D stays accurate

Progress is saved in the player's browser only. Nothing is collected.

AP is a trademark registered by the College Board, which is not affiliated with this project and does not endorse it.
