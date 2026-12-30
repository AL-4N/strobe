/** A target a friend can match or beat: meet this goal with one setting at least this good. */
export interface Dare {
  goal: string;
  control: string;
  want: 'less' | 'more';
  /** The target in words. `value` arrives with its unit: "8.8 m/s". */
  say(value: string): string;
}

const less = (goal: string, control: string, say: Dare['say']): Dare => ({ goal, control, want: 'less', say });
const more = (goal: string, control: string, say: Dare['say']): Dare => ({ goal, control, want: 'more', say });

/** Only levels where one number has room to get better. Where a goal has a single answer there is nothing to beat. */
export const dares: Record<string, Dare> = {
  'two-ways-there': less('land', 'speed', (v) => `Land the ball in the cup at ${v} or slower`),
  'meet-in-the-middle': more('flag', 'blue', (v) => `Meet at the flag with blue going ${v} or faster`),
  'just-before-it-slips': more('edge', 'angle', (v) => `Hold at the last degree before it slips, at ${v} or steeper`),
  'uneven-pulley': more('two', 'left', (v) => `Land the left weight at 2 seconds, with ${v} or more on that side`),
  'banked-turn': more('round', 'speed', (v) => `Get the car all the way round at ${v} or faster`),
  'all-the-way-around': less('around', 'height', (v) => `Get around the loop from ${v} or lower`),
  'spring-into-it': less('ledge', 'squeeze', (v) => `Stop the puck at the ledge, squeezing ${v} or less`),
  'dead-stop': less('stop', 'bounce', (v) => `Stop the red cart dead with a bounciness of ${v} or less`),
  'soft-landing': less('whole', 'give', (v) => `Catch the egg in one piece, with the cushion sinking ${v} or less`),
  'stick-or-bounce': less('over', 'speed', (v) => `Knock the block over at ${v} or slower`),
  'balancing-act': less('level', 'mass', (v) => `Balance the beam with ${v} or less`),
  'where-to-push': less('open', 'force', (v) => `Open the door with a pull of ${v} or less`),
  'arms-in': less('three', 'mass', (v) => `Spin three times as fast, holding ${v} or less in each hand`),
  'barely-floating': less('carry', 'width', (v) => `Carry 12 kg in a boat ${v} wide or narrower`),
  'which-hole-wins': more('hit', 'dish', (v) => `Land the jet in a dish ${v} away or farther`),
  'pinch-the-hose': less('thirty', 'speed', (v) => `Make the second tube stand 30 cm lower at ${v} or slower`),
  'around-the-loop': less('lots', 'out', (v) => `Get 400 J from one loop without going over ${v}`),
  'thread-the-field': less('push', 'charge', (v) => `Push the bead through the gap with ${v} or less`),
  'three-equal-lamps': less('equal', 'voltage', (v) => `Make all three lamps match on ${v} or less`),
  'bend-it': more('proton', 'speed', (v) => `Land a proton on the target at ${v} or faster`),
  'bring-it-into-focus': less('sharp', 'focal', (v) => `Get a sharp picture with a focal length of ${v} or less`),
  'quiet-spot': less('quiet', 'offset', (v) => `Make silence with blue ${v} back or less`),
  'bright-is-not-enough': more('free', 'wavelength', (v) => `Free electrons with light of ${v} or longer`),
  terminal: more('match', 'mass', (v) => `Match the recorded fall with ${v} or more`),
  'read-the-valley': more('trap', 'speed', (v) => `Trap the bead, starting at ${v} or faster`),
  'area-under-the-hit': less('four', 'peak', (v) => `Send the puck off at 4 m/s, never pushing harder than ${v}`),
  'slice-the-rod': less('close', 'slices', (v) => `Get within 1% using ${v} slices or fewer`),
  downhill: less('two', 'start', (v) => `Cross the gate at 2 m/s, starting from ${v} or less`),
  'slide-it-in': less('triple', 'inside', (v) => `Triple the capacitance with the slab ${v} of the way in or less`),
  'time-it': less('two', 'resistance', (v) => `Light the lamp after 2 seconds with ${v} or less`),
  'bend-the-wire': more('cancel', 'radius', (v) => `Cancel the field with a radius of ${v} or more`),
  'slow-fall': less('ten', 'wall', (v) => `Make the magnet drift at 10 cm/s in a wall ${v} thick or thinner`),
};
