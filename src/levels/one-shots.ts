import { deg, rad } from '../physics/constants.ts';
import type { Control, Values } from './types.ts';

/** Picks a random number from a range, in whole steps. */
type Pick = (min: number, max: number, step: number) => number;

/**
 * One shot: the level hides one control and asks for its value. The player works
 * it out and gets one run to prove it.
 *
 * The answers here come from the formula a student would use, not from the level's
 * own code. `one-shots.test.ts` plays every answer and checks that the two agree.
 */
export interface OneShot {
  /** The control to work out. */
  find: string;
  /** The numbers for this question. Names that aren't controls are only for the question. */
  given(pick: Pick): Values;
  ask(values: Values): string;
  /** Every right answer. */
  answers(values: Values): number[];
  /** What the level says when the run comes out right. */
  shows(values: Values): string;
  /** For "the most" and "the least": which side of the exact answer still works. */
  safe?: 'below' | 'above';
  /** Turns down numbers that would make a bad question. */
  fair?(values: Values, answer: number): boolean;
}

const G = 9.8;
const { sqrt, PI } = Math;
/** A number as you'd write it: no trailing zeros, no rounding dust. */
const n = (value: number) => String(Number(value.toFixed(3))).replace('-', '−');
const EARTH = 'Use 9.8 m/s² for g.';

export const oneShots: Record<string, OneShot> = {
  'two-ways-there': {
    find: 'angle',
    given: (pick) => ({ speed: pick(9.4, 11, 0.1) }),
    ask: ({ speed }) => `The ball leaves at ${n(speed!)} m/s. The cup is 8 m away, at the same height as the launcher. What angle lands it in the cup? ${EARTH}`,
    answers: ({ speed }) => {
      const low = deg(Math.asin((G * 8) / speed! ** 2)) / 2;
      return [low, 90 - low];
    },
    shows: () => 'In the cup',
  },
  'meet-in-the-middle': {
    find: 'red',
    given: (pick) => ({ blue: pick(0.8, 2.5, 0.1), start: pick(6, 12, 0.5) }),
    ask: ({ blue, start }) => `Blue’s nose starts at 0 m and moves right at ${n(blue!)} m/s. Red’s nose starts at ${n(start!)} m and moves left. How fast must red go for the noses to touch at the flag, at 4 m?`,
    answers: ({ blue, start }) => [((start! - 4) * blue!) / 4],
    shows: () => 'Met at the flag',
  },
  'just-before-it-slips': {
    find: 'angle',
    given: (pick) => ({ grip: pick(0.25, 0.95, 0.05), mass: pick(1, 4, 0.5) }),
    ask: ({ grip, mass }) => `The block is ${n(mass!)} kg and its coefficient of static friction is ${n(grip!)}. What is the steepest ramp it can sit on?`,
    answers: ({ grip }) => [deg(Math.atan(grip!))],
    shows: () => 'only just',
    safe: 'below',
  },
  'uneven-pulley': {
    find: 'right',
    given: (pick) => ({ left: pick(1.5, 4, 0.25), time: pick(1, 3, 0.5) }),
    ask: ({ left, time }) => `The left weight is ${n(left!)} kg and starts 1.6 m above its pad. How heavy should the right one be so the left one lands after ${n(time!)} s? ${EARTH}`,
    answers: ({ left, time }) => {
      const a = (2 * 1.6) / time! ** 2;
      return [(left! * (G - a)) / (G + a)];
    },
    shows: ({ time }) => `Landed at ${time!.toFixed(2)} s`,
  },
  'banked-turn': {
    find: 'bank',
    given: (pick) => ({ speed: pick(2, 4.6, 0.1) }),
    ask: ({ speed }) => `The car goes round a circle of radius 2.4 m at ${n(speed!)} m/s, on ice. What bank angle gets it round with no friction? ${EARTH}`,
    answers: ({ speed }) => [deg(Math.atan(speed! ** 2 / (G * 2.4)))],
    shows: () => 'All the way round',
  },
  'spring-into-it': {
    find: 'squeeze',
    given: (pick) => ({ stiffness: pick(100, 400, 10), mass: pick(0.5, 2.5, 0.1) }),
    ask: ({ stiffness, mass }) => `The ledge is 1.2 m up. The spring’s stiffness is ${n(stiffness!)} N/m and the puck is ${n(mass!)} kg. How far do you squeeze so the puck stops right at the ledge? ${EARTH}`,
    answers: ({ stiffness, mass }) => [sqrt((2 * mass! * G * 1.2) / stiffness!)],
    shows: () => 'Stopped right at the ledge',
  },
  'same-hill-less-time': {
    find: 'speed',
    given: (pick) => ({ mass: pick(1, 6, 0.5), power: pick(20, 100, 5) }),
    ask: ({ mass, power }) => `The red cart is ${n(mass!)} kg on a 30° slope with no friction. What steady speed takes ${n(power!)} W? ${EARTH}`,
    answers: ({ mass, power }) => [power! / (mass! * G * Math.sin(rad(30)))],
    shows: ({ power }) => `${power} watts`,
  },
  'dead-stop': {
    find: 'target',
    given: (pick) => ({ bounce: pick(0.4, 1, 0.05), speed: pick(1.5, 4, 0.5) }),
    ask: ({ bounce, speed }) => `Red is 2 kg and hits blue at ${n(speed!)} m/s. Blue is standing still. They move apart at ${n(bounce!)} times the speed they came together. What mass should blue be so red stops dead?`,
    answers: ({ bounce }) => [2 / bounce!],
    shows: () => 'Red stopped dead',
  },
  'soft-landing': {
    find: 'give',
    given: (pick) => ({ height: pick(1, 3, 0.1), times: pick(4, 12, 1) }),
    ask: ({ height, times }) => `The egg falls ${n(height!)} m before it touches the cushion. How far must the cushion sink so its average push is ${n(times!)} times the egg’s weight?`,
    answers: ({ height, times }) => [height! / (times! - 1)],
    shows: ({ times }) => `push of ${(times! * 0.06 * G).toFixed(1)} N`,
  },
  'stick-or-bounce': {
    find: 'speed',
    given: (pick) => ({ bounce: pick(0, 0.9, 0.1) }),
    ask: ({ bounce }) => `The ball is 0.5 kg and ${bounce ? `bounces back at ${n(bounce)} times its speed` : 'sticks to the block'}. It takes 3.5 N·s to knock the block over. What is the slowest ball that does it?`,
    answers: ({ bounce }) => [3.5 / (0.5 * (1 + bounce!))],
    shows: () => 'Knocked it over',
    safe: 'above',
  },
  'balancing-act': {
    find: 'distance',
    given: (pick) => ({ mass: pick(2, 6, 0.5) }),
    ask: ({ mass }) => `The red weight is 3 kg, hung 0.8 m from the middle. The blue weight is ${n(mass!)} kg. How far from the middle does it go to keep the beam level?`,
    answers: ({ mass }) => [(3 * 0.8) / mass!],
    shows: () => 'Level',
  },
  'where-to-push': {
    find: 'force',
    given: (pick) => ({ distance: pick(0.5, 1.2, 0.05), angle: pick(30, 90, 5) }),
    ask: ({ distance, angle }) => `The door is 4 kg and 1.2 m long, lying flat. You pull ${n(distance!)} m from the hinge, at ${n(angle!)}° to the door. What is the smallest pull that starts to lift it? ${EARTH}`,
    answers: ({ distance, angle }) => [(4 * G * 0.6) / (distance! * Math.sin(rad(angle!)))],
    shows: () => 'Open',
    safe: 'above',
  },
  'arms-in': {
    find: 'reach',
    given: (pick) => ({ mass: pick(0.5, 3, 0.5), spin: pick(1, 8, 0.5) }),
    ask: ({ mass, spin }) => `Without the weights, the skater’s rotational inertia is 0.3 kg·m². Each hand holds ${n(mass!)} kg, 0.7 m out, and the spin is 2 rad/s. Where should the weights end up for a spin of ${n(spin!)} rad/s?`,
    answers: ({ mass, spin }) => [sqrt((((0.3 + 2 * mass! * 0.49) * 2) / spin! - 0.3) / (2 * mass!))],
    shows: ({ spin }) => `Now ${(spin! / 2).toFixed(2)} times`,
    fair: ({ spin }) => spin !== 2,
  },
  'keep-the-beat': {
    find: 'length',
    given: (pick) => ({ beat: pick(0, 1, 1), mass: pick(0.5, 3, 0.5) }),
    ask: ({ beat, mass }) => `The bob is ${n(mass!)} kg. How long should the string be for one full swing, there and back, to take ${beat ? '2 seconds' : '1 second'}? ${EARTH}`,
    answers: ({ beat }) => [(G * (beat! + 1) ** 2) / (4 * PI ** 2)],
    shows: () => 'Right on the beat',
  },
  'two-springs': {
    find: 'stiffness',
    given: (pick) => ({ mass: pick(0.5, 4, 0.5), times: pick(0.5, 2, 0.5) }),
    ask: ({ mass, times }) => `Blue is 1 kg on a 40 N/m spring. Red is ${n(mass!)} kg. What spring makes red’s swing take ${times === 1 ? 'exactly as long as' : times === 0.5 ? 'half as long as' : times === 2 ? 'twice as long as' : '1.5 times as long as'} blue’s?`,
    answers: ({ mass, times }) => [(40 * mass!) / times! ** 2],
    shows: ({ times }) => (times === 1 ? 'In step with blue' : `Red takes ${times!.toFixed(2)} times`),
    fair: ({ mass, times }) => mass !== 1 || times !== 1,
  },
  'barely-floating': {
    find: 'cargo',
    given: (pick) => ({ width: pick(0.25, 0.5, 0.01), water: pick(0, 1, 1) }),
    ask: ({ width, water }) => `The boat is a box 0.40 m long, ${n(width!)} m wide and 0.15 m deep. It weighs 2 kg empty. The water is ${water ? 'salty, 1025' : 'fresh, 1000'} kg/m³. How much cargo can it carry before it sinks?`,
    answers: ({ width, water }) => [(water ? 1025 : 1000) * width! * 0.4 * 0.15 - 2],
    shows: () => 'to spare',
    safe: 'below',
  },
  'which-hole-wins': {
    find: 'dish',
    given: (pick) => ({ water: pick(1.2, 2, 0.1), hole: pick(0.1, 1.8, 0.05) }),
    ask: ({ water, hole }) => `The water is ${n(water!)} m deep and the hole is ${n(hole!)} m above the bench. How far away does the jet land?`,
    answers: ({ water, hole }) => [2 * sqrt(hole! * (water! - hole!))],
    shows: () => 'In the dish',
    fair: ({ water, hole }) => water! - hole! > 0.09,
  },
  'pinch-the-hose': {
    find: 'narrow',
    given: (pick) => ({ speed: pick(0.3, 1, 0.05), drop: pick(10, 40, 5) }),
    ask: ({ speed, drop }) => `The pipe is 4 cm wide, and water moves along it at ${n(speed!)} m/s. How wide should the narrow part be so its tube stands ${n(drop!)} cm lower? ${EARTH}`,
    answers: ({ speed, drop }) => [4 * sqrt(speed! / sqrt(speed! ** 2 + (2 * G * drop!) / 100))],
    shows: ({ drop }) => `${drop!.toFixed(1)} cm lower`,
  },
  'around-the-loop': {
    find: 'back',
    given: (pick) => ({ out: pick(120, 300, 10), big: pick(2, 4, 0.5), work: pick(50, 400, 50) }),
    ask: ({ out, big, work }) => `The gas grows from 1 L to ${n(big!)} L at ${n(out!)} kPa. It’s cooled, then squeezed back at a lower steady pressure. What pressure gives ${n(work!)} J of work per loop?`,
    answers: ({ out, big, work }) => [out! - work! / (big! - 1)],
    shows: ({ work }) => `${work} J of work out`,
  },
  'bend-it': {
    find: 'speed',
    given: (pick) => ({ kind: pick(0, 1, 1), field: pick(0.05, 0.5, 0.01) }),
    ask: ({ kind, field }) => `${kind ? 'An alpha particle has a mass of 6.64 × 10⁻²⁷ kg and a charge of 3.20 × 10⁻¹⁹ C.' : 'A proton has a mass of 1.67 × 10⁻²⁷ kg and a charge of 1.60 × 10⁻¹⁹ C.'} The field is ${n(field!)} T. What speed makes it land 8 cm away, after half a circle?`,
    answers: ({ kind, field }) => [((kind ? 3.2e-19 / 6.64e-27 : 1.6e-19 / 1.67e-27) * field! * 0.04) / 1e5],
    shows: () => 'On target',
  },
  'bring-it-into-focus': {
    find: 'focal',
    given: (pick) => ({ lens: pick(15, 65, 1) }),
    ask: ({ lens }) => `The screen is 80 cm from the candle, and the lens is ${n(lens!)} cm from the candle. What focal length makes the picture sharp?`,
    answers: ({ lens }) => [(lens! * (80 - lens!)) / 80],
    shows: () => 'Sharp',
  },
  'quiet-spot': {
    find: 'offset',
    given: (pick) => ({ frequency: pick(170, 850, 10) }),
    ask: ({ frequency }) => `Both speakers play ${n(frequency!)} Hz, and sound travels at 340 m/s. How far back should blue go to make silence at the microphone?`,
    answers: ({ frequency }) => [1, 3, 5, 7, 9].map((odd) => (odd * 340) / (2 * frequency!)),
    shows: () => 'Silence',
  },
  'bright-is-not-enough': {
    find: 'wavelength',
    given: (pick) => ({ metal: pick(0, 2, 1), extra: pick(0.2, 1.6, 0.1) }),
    ask: ({ metal, extra }) => `It takes ${n([2.1, 2.3, 2.9][metal!]!)} eV to free an electron from ${['caesium', 'sodium', 'calcium'][metal!]}. What wavelength sends electrons off with ${n(extra!)} eV each? A photon’s energy is 1240 eV·nm divided by its wavelength.`,
    answers: ({ metal, extra }) => [1240 / ([2.1, 2.3, 2.9][metal!]! + extra!)],
    shows: ({ extra }) => `with ${extra!.toFixed(2)} eV each`,
  },
  terminal: {
    find: 'drag',
    given: (pick) => ({ mass: pick(0.2, 2, 0.1), top: pick(3, 12, 0.5) }),
    ask: ({ mass, top }) => `The weight is ${n(mass!)} kg, and the drag on it is *b* times its speed. What *b* makes it level off at ${n(top!)} m/s? ${EARTH}`,
    answers: ({ mass, top }) => [(mass! * G) / top!],
    shows: ({ top }) => `Levels off at ${top!.toFixed(1)} m/s`,
  },
  'read-the-valley': {
    find: 'speed',
    given: (pick) => ({ hill: pick(0.8, 2.6, 0.1) }),
    ask: ({ hill }) => `The dip is 0.4 m up and the hill is ${n(hill!)} m up. There’s no friction. What is the slowest start from the dip that gets the bead over the hill? ${EARTH}`,
    answers: ({ hill }) => [sqrt(2 * G * (hill! - 0.4))],
    shows: () => 'It got away',
    safe: 'above',
  },
  'area-under-the-hit': {
    find: 'peak',
    given: (pick) => ({ shape: pick(0, 2, 1), last: pick(15, 100, 5) }),
    ask: ({ shape, last }) => `The puck is 0.5 kg and starts at rest. The kick lasts ${n(last!)} ms. On the graph it’s ${['a flat block', 'a triangle', 'half of a sine wave'][shape!]}. What peak force sends the puck off at 4 m/s?`,
    answers: ({ shape, last }) => [2 / ((last! / 1000) * [1, 1 / 2, 2 / PI][shape!]!)],
    shows: () => 'It left at 4.0 m/s',
  },
  'off-center-hit': {
    find: 'hit',
    given: (pick) => ({ blow: pick(0.5, 3, 0.1), spin: pick(2, 15, 1) }),
    ask: ({ blow, spin }) => `The rod is 1 kg and 1 m long, floating freely. The hammer gives it ${n(blow!)} N·s. How far above the middle should it land to make the rod spin at ${n(spin!)} rad/s?`,
    answers: ({ blow, spin }) => [spin! / 12 / blow!],
    shows: ({ blow, spin }) => {
      const bottom = blow! - spin! / 2;
      return `${bottom > 0 ? 'started forward' : 'kicked back'} at ${Math.abs(bottom).toFixed(1)} m/s`;
    },
    // Closer than this and the level calls the bottom end still.
    fair: ({ blow, spin }) => Math.abs(blow! - spin! / 2) > 0.3,
  },
  'swing-anything': {
    find: 'size',
    given: (pick) => ({ shape: pick(0, 2, 1) }),
    ask: ({ shape }) => `A plain pendulum 0.6 m long sets the beat. A ${['thin rod hangs from one end. How long must it be', 'thin hoop hangs from its rim. What radius does it need', 'solid disk hangs from its rim. What radius does it need'][shape!]} to swing in time?`,
    answers: ({ shape }) => [0.6 * [3 / 2, 1 / 2, 2 / 3][shape!]!],
    shows: () => 'keeps perfect time',
  },
  downhill: {
    find: 'start',
    given: (pick) => ({ gate: pick(0, 800, 50), charge: pick(0.5, 4, 0.5), speed: pick(0.5, 2.5, 0.1) }),
    ask: ({ gate, charge, speed }) => `The bead is 1 gram with a charge of ${n(charge!)} µC, and it starts from rest. The gate is at ${n(gate!)} V. What voltage at the start makes it cross the gate at ${n(speed!)} m/s?`,
    answers: ({ gate, charge, speed }) => [gate! + (0.5 * 0.001 * speed! ** 2) / (charge! * 1e-6)],
    shows: ({ speed }) => `Through the gate at ${speed!.toFixed(2)} m/s`,
    // The rail dips to 300 V in the middle, so a start below that goes nowhere.
    fair: (_, answer) => answer > 330,
  },
  'slide-it-in': {
    find: 'inside',
    given: (pick) => ({ kappa: pick(2, 6, 0.5), times: pick(1.2, 5, 0.1) }),
    ask: ({ kappa, times }) => `The slab’s dielectric constant is ${n(kappa!)}. How far in should it go, as a fraction of the plates’ width, to make the capacitance ${n(times!)} times as big?`,
    answers: ({ kappa, times }) => [(times! - 1) / (kappa! - 1)],
    shows: ({ times }) => `${n(times!)} times the capacitance`,
  },
  'time-it': {
    find: 'resistance',
    given: (pick) => ({ capacitance: pick(10, 100, 5), time: pick(1, 6, 0.5) }),
    ask: ({ capacitance, time }) => `The lamp comes on when the capacitor reaches 63% of the battery’s voltage. The capacitor is ${n(capacitance!)} µF. What resistor makes that take ${n(time!)} s?`,
    answers: ({ capacitance, time }) => [(time! / (capacitance! * 1e-6)) / 1000],
    shows: ({ time }) => `after ${time!.toFixed(2)} s`,
  },
  'bend-the-wire': {
    find: 'radius',
    given: (pick) => ({ current: -pick(1, 6, 0.1), angle: pick(90, 360, 30) }),
    ask: ({ current, angle }) => `The room’s field is 20 µT. The arc covers ${n(angle!)}° and carries ${n(-current!)} A, in the direction that fights it. What radius cancels the field at the dot? μ₀ is 4π × 10⁻⁷ T·m/A.`,
    answers: ({ current, angle }) => [((4e-7 * PI * -current! * rad(angle!)) / (4 * PI) / 20e-6) * 100],
    shows: () => 'Cancelled',
  },
  'dont-trip-it': {
    find: 'heater',
    given: (pick) => ({ lamps: pick(1, 8, 1) }),
    ask: ({ lamps }) => `${lamps === 1 ? 'One lamp is' : `${n(lamps!)} lamps are`} on, and each one takes 0.5 A from the 120 V supply. The breaker trips above 15 A. What is the lowest heater resistance that won’t trip it?`,
    answers: ({ lamps }) => [120 / (15 - 0.5 * lamps!)],
    shows: () => 'only just',
    safe: 'above',
  },
  'float-the-wire': {
    find: 'current',
    given: (pick) => ({ field: pick(0.1, 0.5, 0.05), mass: pick(10, 60, 5) }),
    ask: ({ field, mass }) => `The rod is 20 cm long and ${n(mass!)} g, in a field of ${n(field!)} T. What current makes it float? ${EARTH}`,
    answers: ({ field, mass }) => [((mass! / 1000) * G) / (field! * 0.2)],
    shows: () => 'It floats',
  },
  'pull-for-light': {
    find: 'speed',
    given: (pick) => ({ field: pick(0.3, 1, 0.05), lamp: pick(2, 10, 0.5), power: pick(1.5, 5, 0.5) }),
    ask: ({ field, lamp, power }) => `The rails are 0.5 m apart, the field is ${n(field!)} T and the lamp is ${n(lamp!)} Ω. How fast must you pull the rod to give the lamp ${n(power!)} W?`,
    answers: ({ field, lamp, power }) => [sqrt(power! * lamp!) / (field! * 0.5)],
    shows: ({ power }) => `glowed at ${power!.toFixed(1)} W`,
  },
  'bend-the-beam': {
    find: 'angle',
    given: (pick) => ({ index: pick(1.1, 1.8, 0.05) }),
    ask: ({ index }) => `The liquid’s index is ${n(index!)}. The red target is in the air, 50° from the normal. What angle should the laser make with the normal to hit it?`,
    answers: ({ index }) => [deg(Math.asin(Math.sin(rad(50)) / index!))],
    shows: () => 'On the red target',
  },
  'stripes-of-light': {
    find: 'gap',
    given: (pick) => ({ wavelength: pick(400, 700, 10), distance: pick(1, 3, 0.1), apart: pick(4, 15, 1) }),
    ask: ({ wavelength, distance, apart }) => `The light is ${n(wavelength!)} nm and the screen is ${n(distance!)} m away. How far apart should the slits be to put the bright stripes ${n(apart!)} mm apart?`,
    answers: ({ wavelength, distance, apart }) => [((wavelength! * 1e-9 * distance!) / (apart! * 1e-3)) * 1000],
    shows: ({ apart }) => `${apart!.toFixed(1)} mm apart`,
  },
  'inside-the-ball': {
    find: 'r',
    given: (pick) => ({ kind: 0, charge: pick(2, 10, 0.5), field: pick(1, 8, 0.5) }),
    ask: ({ charge, field }) => `The plastic ball’s radius is 10 cm and it holds ${n(charge!)} nC, spread evenly all the way through. How far from its center is the field ${n(field!)} kN/C? There’s more than one answer, and any of them will do. k is 8.99 × 10⁹ N·m²/C².`,
    answers: ({ charge, field }) => {
      const [kq, strong] = [8.99e9 * charge! * 1e-9, field! * 1000];
      const [inside, outside] = [(strong * 0.1 ** 3) / kq, sqrt(kq / strong)];
      return inside < 0.1 ? [inside * 100, outside * 100] : [];
    },
    shows: ({ field }) => `is ${field!.toFixed(2)} kN/C`,
    // Within a hair of the surface the two answers run into each other.
    fair: ({ charge, field }) => field! < 0.85 * 0.899 * charge!,
  },
  'slow-to-start': {
    find: 'coil',
    given: (pick) => ({ resistance: pick(3, 11.5, 0.5), time: pick(0.1, 1, 0.1) }),
    ask: ({ resistance, time }) => `The battery is 12 V, the resistor is ${n(resistance!)} Ω and the lamp needs 1 A. What inductance makes it come on after ${n(time!)} s?`,
    answers: ({ resistance, time }) => [(-time! * resistance!) / Math.log(1 - resistance! / 12)],
    shows: ({ time }) => `after ${time!.toFixed(2)} s`,
  },
  'coast-to-a-stop': {
    find: 'field',
    given: (pick) => ({ speed: pick(3, 10, 0.5), mass: pick(0.1, 1, 0.1) }),
    ask: ({ speed, mass }) => `The rod is ${n(mass!)} kg and starts at ${n(speed!)} m/s. The rails are 0.5 m apart and joined by 0.5 Ω. What field stops it at the flag, 3 m away?`,
    answers: ({ speed, mass }) => [sqrt((mass! * 0.5 * speed!) / (0.5 ** 2 * 3))],
    shows: () => 'Stopped right at the flag',
  },
  'smooth-ride': {
    find: 'fade',
    given: (pick) => ({ pickup: pick(1.5, 6, 0.1) }),
    ask: ({ pickup }) => `The tram’s speed is v = at − bt², with a = ${n(pickup!)} m/s². What b makes it stop at the station, 6 m away?`,
    answers: ({ pickup }) => [sqrt(pickup! ** 3 / 36)],
    shows: () => 'Stopped at the station',
  },
  'not-in-the-middle': {
    find: 'pivot',
    given: (pick) => ({ left: pick(0, 5, 0.5), right: pick(0.5, 5, 0.5) }),
    ask: ({ left, right }) => `The rod is 1 m long. Its density goes evenly from ${n(left!)} kg/m at the left end to ${n(right!)} kg/m at the right. How far from the left end does it balance?`,
    answers: ({ left, right }) => [(left! + 2 * right!) / (3 * (left! + right!))],
    shows: () => 'Balanced',
    // With both ends the same there is nothing to work out.
    fair: ({ left, right }) => left !== right,
  },
  'into-orbit': {
    find: 'speed',
    given: (pick) => ({ height: pick(1000, 6000, 500) }),
    ask: ({ height }) => `The satellite is ${height!.toLocaleString('en-US')} km above the ground. How fast must it go to fly in a circle? The Earth’s radius is 6,371 km, and GM is 3.99 × 10¹⁴ m³/s².`,
    answers: ({ height }) => [sqrt(3.99e14 / ((6371 + height!) * 1000)) / 1000],
    shows: () => 'A circle',
  },
};

/** The same seed always gives the same numbers, so a link can share a question. */
function picker(seed: number): Pick {
  let state = seed >>> 0;
  const random = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
  return (min, max, step) => Number((min + Math.floor(random() * (Math.round((max - min) / step) + 1)) * step).toFixed(6));
}

export interface Question {
  seed: number;
  control: Control;
  text: string;
  /** Settings for the scene, without the one being asked for. */
  given: Values;
  answers: number[];
  /** Whether a reply is close enough to count, allowing for rounding along the way. */
  close(reply: number): boolean;
  /** The setting to play for a reply. A close one gets the exact answer, so rounding never spoils the run. */
  setting(reply: number): number;
  /**
   * Whether the run proved the reply. A run that works counts even if the reply was a little off,
   * except when the question asks for the most or the least, where many settings work and one is right.
   */
  proved(reply: number, headline: string): boolean;
  /** Set when the run can work without the reply being right. */
  extreme: boolean;
}

export const SEEDS = 9999;

/** Writes the question with this number, or nothing if the level has no one-shot. */
export function question(level: string, controls: Control[], seed: number): Question | undefined {
  const shot = oneShots[level];
  const control = controls.find(({ id }) => id === shot?.find);
  if (!shot || !control) return undefined;
  const pick = picker(seed);
  for (let tries = 0; tries < 500; tries++) {
    const values = shot.given(pick);
    const answers = shot.answers(values).filter((answer) => answer >= control.min && answer <= control.max && (shot.fair?.(values, answer) ?? true));
    if (!answers.length) continue;
    const nearest = (reply: number) => answers.reduce((best, answer) => (Math.abs(answer - reply) < Math.abs(best - reply) ? answer : best));
    const shows = shot.shows(values);
    const close = (reply: number) => Math.abs(reply - nearest(reply)) <= Math.max(0.03 * nearest(reply), control.step / 2) + 1e-9;
    const nudge = shot.safe === 'above' ? 1.003 : shot.safe === 'below' ? 0.997 : 1;
    return {
      seed,
      control,
      text: shot.ask(values),
      given: Object.fromEntries(Object.entries(values).filter(([id]) => controls.some((other) => other.id === id))),
      answers,
      close,
      setting: (reply) => (close(reply) ? Number((nearest(reply) * nudge).toPrecision(4)) : reply),
      proved: (reply, headline) => headline.includes(shows) && (close(reply) || !shot.safe),
      extreme: Boolean(shot.safe),
    };
  }
  throw new Error(`No fair numbers for ${level}`);
}
