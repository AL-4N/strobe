# Adding a level

`src/levels/two-springs.ts` is a good one to copy from: it's short and uses most of the parts.

1. **Write the level** in `src/levels/your-level.ts` with `defineLevel` from `kit.ts`.
2. **List it** in `src/levels/catalogue.ts`. Its `id`, `title` and goal count must match the level.
3. **Hang it on the map.** Add `levels.yourLevel` to a unit in `src/courses/`. The same level can go in several courses. To save a spot for an idea, use `planned('Title', 'What the player does')`.
4. **Check the physics** in `src/levels/physics.test.ts` against a number you worked out by hand.
5. **Turn it into a problem.** Add an entry to `src/levels/one-shots.ts` if one of its controls can be worked out on paper. See below.
6. **Give friends something to beat.** Add a line to `src/levels/dares.ts` if a goal can be met with more or less of something: "Float the rod on 4 A or less". Skip it if the goal has only one answer.
7. Run `npm run check`, then play it with a mouse, a keyboard and a phone-sized window. Play it several times in a row with different settings, too.

`every-level.test.ts` checks some things for you: that a level starts unsolved, that the sliders can reach every goal, that each run ends with a headline and makes a sound, and that every step of the walkthrough has a working close-up.

## A level has two halves

**The plan** is the physics, with no graphics in it. `plan(values)` works out the whole run in advance and returns:

| Part | Job |
| --- | --- |
| `time` | How long the run lasts, in seconds of real physics. |
| `at(t)` | The state at any moment. It must not depend on earlier calls. |
| `result` | The headline and the goals met. The headline says what happened with a number in it: "0.42 m short". |
| `marks` | Optional names for moments, in seconds, such as `{ hit: 1.2 }`. |
| `sounds` | What the run sounds like: `{ at: 1.2, play: 'thud', loud: 0.8 }`. Sounds that carry on, like `hum`, take a `last` in seconds, and pitched ones take a `pitch` in hertz. `src/sound.ts` has the full list. |

**The rig** is the 3D side. `rig(stage)` adds props to `stage.props` and returns:

| Part | Job |
| --- | --- |
| `draw(state, values, t)` | Puts everything where it belongs at that moment. |
| `readouts(state, values)` | The two live numbers beside the controls. |
| `bounds` | What must stay in view, in metres. |
| `views` | Close-ups for the walkthrough, by name. |
| `forces`, `trail`, `drag` | Optional: arrows for the extra layer, objects that leave strobe copies, and dragging in the scene. |
| `runs` | Optional: how many runs keep their copies on screen. Leave it at 1 unless different settings take clearly different paths. |
| `clear(state)` | Optional: false while a copy would sit inside something else, like the open spring in `spring-into-it.ts`. The trail starts once it's true. |
| `line` | Optional: `false` for a level that draws its own path. The copies and dots stay. |

Because the plan can give any moment, a run can be played, paused, dragged through by hand and tested without any extra work.

The first two levels, `two-ways-there` and `all-the-way-around`, came before this and build their scenes by hand. Both ways work.

## "Why it works"

`steps.default` is the algebra version. Add `'physics-c-mechanics'` or another course for its own version. Each step has:

- `title` and `text`. Put asterisks around symbols in `text`.
- `sheet`: the AP equation sheet formulas the step starts from, by name, such as `['springPeriod']`. `src/levels/sheet.ts` has them all, written the way each course's sheet prints them. A test fails if a formula isn't on the sheet of every course that shows the step.
- `math`: what those turn into here, written like `T = 2π sqrt{m/k}`. Use a list for several lines of working. `src/ui/math.ts` lists what it understands.
- `view`: which close-up to use. A view returns a `focus` (where the camera goes) and `forces` (the arrows to draw).
- `at`: the moment to stop at, from 0 to 1, or the name of a mark.
- `scrub`: a label for a slider that moves through the run.
- `values`: settings to show the step with. Leave it out to use the player's own.
- `ask`: a question to guess at first. It never blocks the next step.

Start with the object on its own and the forces on it. Four or five steps is plenty, with one idea in each.

In `math`, a derivative is `{dv}/{dt}`, and words go in quotes with two spaces on each side: `a - 2bt = 0  "so"  t = a/{2b}`. A fraction takes in one thing on each side of the slash, so group longer ones: `t/{RC}`.

## One shot

An entry in `one-shots.ts` hides one control and asks for its value:

- `find`: the control to work out.
- `given(pick)`: the numbers for this question. `pick(1, 6, 0.5)` gives a random one from 1 to 6 in steps of 0.5. Names that aren't controls are only used in the question.
- `ask(values)`: the question. Give every number the player needs, including constants.
- `answers(values)`: every right answer, from the formula a student would use. Don't call the level's own code, because the test compares the two.
- `shows(values)`: words from the headline that prove it worked.
- `safe`: only for "the most" or "the least". It says which side of the exact answer still works.
- `fair`: optional. Turns down numbers that make a bad question.

`one-shots.test.ts` answers twelve questions per level, plays each answer through the real level, and checks that wrong answers fail.

## Ground rules for 3D

- One world unit is one metre. Scale big or tiny things to fit, and put the real numbers on the labels.
- Keep all motion in the z = 0 plane. That plane is always drawn exactly to scale.
- Scenes work best about 10 wide and 5 tall.
- Build from `src/stage/parts.ts` (carts, blocks, springs, ropes, dials, graphs, labels) and `src/stage/props.ts` (materials and shapes).

## A new unit

Add it to the course file with a `paper` from `src/styles/papers.ts` and a `toy` from `src/stage/toys.ts`.
