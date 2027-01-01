# Design rules

## Between a game and a lesson

- **The physics is the mechanic.** If a level would still work with the physics swapped out, it isn't done.
- **No quizzes.** Nobody answers a question to unlock something fun. The walkthrough asks for a guess now and then, because guessing first makes the answer stick. Skipping it or getting it wrong costs nothing.
- **No points, lives, streaks or timers.** A miss tells you how far off you were, and that is enough to try again.
- **Three goals, in this order:** make it work, make it work well, use what you noticed. The third should be hard to brute-force and easy once the idea clicks.
- **One shot is for people who want a problem.** It's the same level with the numbers filled in and the slider taken away. You choose to go there, it unlocks nothing, and a wrong answer still gets a run, because seeing it miss is the feedback.
- **Challenges are between friends.** A link carries the target. There are no accounts, no leaderboard and nothing to keep up.
- **The first minute is taught in the level itself.** Three short hints point at the sliders, the button and the goals, once, on the first visit only.
- **Keys are shown where they work.** A small key cap sits on the button it presses, and only for people with a mouse, who most likely have a keyboard. Space always means the run, even straight after a click somewhere else. Someone who tabbed to a button gets that button.
- **The explanation waits to be asked for.** "Why it works" is always there and never pops up.
- **The explanation is played, not read.** The camera moves in, the run stops at the moment that matters, and the forces appear on the object itself. Each step says one thing in two or three sentences.
- **Formulas come from the exam's own sheet.** A step shows the ones it starts from exactly as the course's AP equation sheet prints them, set apart from what they turn into here. Anything outside that panel is something the player has to be able to work out.
- **Use the course's words** where they appear on the exam: normal force, kinetic energy, range.

## The look

A photographer's studio. Each unit is shot on its own roll of colored paper, with models in timber, enamel and brass.

- The paper is the color. Interface elements are ink or white, laid straight on it.
- The strobe trail is the signature. Copies are always equal time steps apart and never overlap. Slow or large objects get a longer step instead, with small dots on the shorter beat between them. A thin line joins them up. The trail pales with age, so its strong end is where the object is now, and only the real object has its full color. The length of a beat is written beside the result. Where runs take different paths, earlier ones stay and fade toward the paper so they can be compared.
- **Never flash the screen.** Real strobe lights can trigger seizures. Exposures only ever add a still object.
- Type is Gabarito. Symbols and equations are STIX Two, the typeface physics journals use.
- On the map, a longer paper means a bigger share of the exam. Every sheet has the same extra length at the top for its cards.

## The sound

Small and wooden, like the props. Each sound is something in the scene happening, timed by the run itself, and pitch means something where it can: a stronger field pings higher, and "Quiet spot" plays the real note and fades when the waves cancel. Nothing plays before the first click, there's no music, and nothing depends on hearing it.

## 3D that still measures

Ordinary perspective makes rulers lie: things nearer the camera look bigger and shift sideways. The camera in `src/stage/lens.ts` avoids that. It stands to one side so you can see depth, keeps facing straight ahead, and slides its lens to compensate, the way architects photograph buildings. Everything in the z = 0 plane is then exactly to scale, and stays put while the camera follows the pointer. `lens.test.ts` holds it to that.

"Look around" swaps to a normal orbiting camera for a better look, then comes back.

The map uses the same trick. Its headings and links are ordinary page text on the z = 0 plane, with 3D paper built behind them.

## Speed

- Real shadows from two lights and no post-processing, so it can run on school laptops.
- Frames are drawn only while something moves.
- With reduced motion turned on, the camera cuts between views instead of gliding.
- The 3D code loads after the page text, and each level loads when it is opened or pointed at.
- Without WebGL the map falls back to flat paper drawn in CSS.
