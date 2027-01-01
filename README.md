# Strobe

A physics toy box for AP Physics 1, Physics 2 and Physics C. You launch, drop and spin things in a 3D photo studio. Everything that moves leaves a trail of copies at equal time steps, like a strobe photograph, with a line along its path. Wide gaps mean fast, so you can see the physics in the spacing.

![The unit map: eight rolls of colored paper, each with a small physics toy](docs/images/map.jpg)

![A level: two launch angles landing in the same cup](docs/images/level.jpg)

## What's in it

51 levels, with at least one for every unit of all four courses.

| Course | Units | Levels |
| --- | --- | --- |
| Physics 1 | 8 | 22 |
| Physics 2 | 7 | 12 |
| Physics C: Mechanics | 7 | 11 |
| Physics C: E&M | 6 | 9 |

Three of the mechanics levels appear in both Physics 1 and Physics C, with calculus in the second.

![A level: a satellite halfway around a stretched orbit, moving slower the farther it gets](docs/images/orbit.jpg)

**Why it works** is part of the toy. Each level has a walkthrough that moves the camera in on the object, stops the run at the moment that matters and draws the forces on it. You can drag through the motion, tap an arrow to see what it is, and guess before you're told. Guesses are never scored. Steps that start from a formula on the AP equation sheet show it the way your course's sheet prints it, then what it turns into for this object.

![The walkthrough: the camera has moved in on the sled as it enters the loop, with its forces drawn and the equation sheet's formula beside them](docs/images/why.jpg)

**One shot** turns a level into a problem. It gives you the numbers and takes away the sliders, you work out the answer on paper, and you get one run to prove it. The numbers are new every time.

**Challenge a friend** copies a link with a target to beat, or the same one-shot numbers you had. There are no accounts. The target is in the link and nowhere else.

Everything also has a sound: the ball lands, the track hums, the breaker clacks. The browser makes the sounds itself, and there's a mute button on every level.

## Keys

The game shows these beside what they do, on anything with a mouse.

| Key | What it does |
| --- | --- |
| Space or Enter | Runs the level. In a one shot, Enter sends your answer. |
| ← → | In "Why it works", the last step and the next one. |
| Esc | Closes "Why it works". |
| ← ↑ ↓ → | In "Look around", turns the scene. |

Tab reaches everything else, and the arrow keys move a slider once you're on it.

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

- **Nothing secret belongs in this project.** The game needs no API key. Anything in `src/` or `public/` is sent to every player, so a key placed there is public.
- `npm run secrets` looks for keys, password files and personal paths in the repo and the built site. It runs before every deploy and in CI. It knows common key formats, not every possible secret.
- `public/_headers` tells browsers to run only the site's own code, contact no other site, and refuse to be embedded in another page.
- If a level ever needs a secret, put it on the server with `npx wrangler secret put NAME` and read it from a Worker, never from the page.

## Where things are

```
src/
  courses/   Units, exam weights and level lists for each course. Plain data.
  levels/    One file per level, plus catalogue.ts, which lists them all.
  physics/   Shared motion code with no graphics in it. Tested against textbook results.
  stage/     The 3D studio: renderer, camera, lights, props, strobe trail, arrows, toys.
  screens/   The unit map and the level screen.
  ui/        Sliders, the walkthrough, one-shot answers, first-visit hints, equations.
  styles/    CSS, and papers.ts for the unit colors.
  sound.ts   Every sound, made from scratch. There are no audio files.
  links.ts   Challenge links: writing them and reading them.
```

- [Adding a level](docs/adding-a-level.md)
- [Design rules](docs/design.md): how it stays between a game and a lesson, and how the 3D stays accurate

Progress is saved in the player's browser only. Nothing is collected.

AP is a trademark registered by the College Board, which is not affiliated with this project and does not endorse it.
