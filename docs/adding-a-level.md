# Adding a level

Pick a planned level from `src/courses/`, or make up your own. `src/levels/two-ways-there.ts` is the best one to copy from.

1. **Physics first.** Put the motion in `src/physics/` as plain functions, and test it against a result you can work out by hand. No graphics in this folder.
2. **Write the level** in `src/levels/your-level.ts`. Export a `Level` (see `types.ts`) with its controls, three goals, a note and a `build` function that returns the running scene.
3. **List it** in `src/levels/catalogue.ts`. Its `id`, `title` and goal count must match the level. A test checks this.
4. **Hang it on the map.** In the course file, swap the `planned(...)` entry for `levels.yourLevel`. The same level can go in several courses.
5. Run `npm run check`, then play it with a mouse, a keyboard and a phone-sized window.

## The scene

`build(stage, done)` adds props to `stage.props` and returns an object with these parts:

| Method | Job |
| --- | --- |
| `set(values)` | A control moved. Put everything back at the start. |
| `run()` | The player pressed the main button. |
| `update(dt)` | Move things. Return `true` while anything is still moving. |
| `readouts()` | The live numbers beside the controls. |
| `bounds()` | What must stay in view, in metres. |
| `overlay(on)` | Show or hide the arrows. |
| `drag(point)` | Turn a drag in the scene into control values. |

Call `done({ headline, met })` once per run. The headline says what happened with a number in it: "0.42 m short".

## Ground rules for 3D

- One world unit is one metre.
- Keep all motion in the z = 0 plane. That plane is always drawn exactly to scale.
- Step motion with `FixedClock`, so results don't depend on frame rate.
- Build props from `src/stage/props.ts`: `paint`, `wood`, `metal`, `turned`, `sweep`.
- Leave exposures with `Strobe`, every 0.1 seconds unless there is a reason not to.

## A course-specific note

`notes.default` is the algebra version. Add `'physics-c-mechanics'` for a calculus one.

## A new unit

Add it to the course file with a `paper` from `src/styles/papers.ts` and a `toy` from `src/stage/toys.ts`.
