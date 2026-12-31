import { block, Board, COBALT, disc, flag, sample, table, Tag, TOMATO } from '../stage/parts.ts';
import { BRASS, INK, metal, paint, post, prop, turned } from '../stage/props.ts';
import { Rails } from '../stage/rails.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';
import * as THREE from 'three';

/** Between the rails, in metres, and the resistance that joins them, in ohms. */
const GAP = 0.5;
const OHMS = 0.5;
const FLAG = 3;
/** The rails run out here. */
const TRACK = 4.6;
const [START, LOAD] = [-2.1, -3.5];
const SHOW = { speed: 4, field: 0.8, mass: 0.24 };

/** How long the rod takes to lose most of its speed, in seconds, and how far it gets before it stops. */
export const slowing = (field: number, mass: number) => (mass * OHMS) / (field * GAP) ** 2;
export const coast = (speed: number, field: number, mass: number) => speed * slowing(field, mass);

export default defineLevel({
  id: 'coast-to-a-stop',
  title: 'Coast to a stop',
  brief: 'The rod gets one shove and then coasts through a magnetic field, with no friction. Make it stop at the flag, 3 m away.',
  verb: 'Shove it',
  overlayLabel: 'Force arrows',
  every: 0.05,
  controls: {
    speed: { label: 'Speed', symbol: 'v₀', unit: 'm/s', min: 3, max: 10, step: 0.1, start: 4 },
    field: { label: 'Field', symbol: 'B', unit: 'T', min: 0.2, max: 1, step: 0.01, start: 0.5 },
    mass: { label: 'Rod', symbol: 'm', unit: 'kg', min: 0.1, max: 1, step: 0.02, start: 0.2 },
  },
  goals: [
    { id: 'flag', text: 'Stop the rod at the flag' },
    { id: 'fast', text: 'Do it from 8 m/s or faster' },
    { id: 'heavy', text: 'Do it with a rod of 0.4 kg or more' },
  ],
  steps: {
    default: [
      {
        title: 'Nothing touches it, yet it slows',
        text: 'The moving rod makes a voltage *BLv*. That drives a current around the loop, and the field pushes back on the current.',
        sheet: ['faraday'],
        math: ['abs{ℰ} = BL {dx}/{dt} = BLv', 'I = {BLv}/R'],
        view: 'rod',
        values: SHOW,
        at: 0.08,
        ask: {
          question: 'There’s no friction. Where does the rod’s energy go?',
          choices: ['It heats the resistor', 'Into the magnet', 'It’s stored in the field'],
          right: 0,
          because: 'Current through a resistor makes heat. By the end, all of the ½mv² the rod started with has gone there.',
        },
      },
      {
        title: 'The push fades with the speed',
        text: 'Put the current into *F* = *BIL* and the force comes out proportional to the speed. As the rod slows, the brake gets weaker.',
        sheet: ['wireForce'],
        math: 'F = -{B^2 L^2}/R v',
        view: 'rod',
        values: SHOW,
        at: 0.2,
        scrub: 'Move the rod',
      },
      {
        title: 'Solve for the speed',
        text: 'Newton’s second law gives a rate of change that’s proportional to what’s left. That always means an exponential.',
        math: ['m {dv}/{dt} = -{B^2 L^2}/R v', 'v = v_0 e^{-t/τ},  τ = {mR}/{B^2 L^2}'],
        view: 'graph',
        values: SHOW,
        at: 0.5,
        scrub: 'Move the clock',
      },
      {
        title: 'Forever, but not far',
        text: 'In theory it never quite stops. But the distance is the area under this curve, and that adds up to something finite.',
        math: 'x = ∫_0^∞ v_0 e^{-t/τ} dt = v_0 τ',
        view: 'graph',
        values: SHOW,
        at: 1,
      },
      {
        title: 'What sets the distance',
        text: 'Twice the mass or twice the speed goes twice as far. Twice the field stops it in a quarter of the distance, because *B* counts once for the voltage and once for the push.',
        math: 'x = {m R v_0}/{B^2 L^2}',
        view: 'whole',
        values: { speed: 8, field: 0.8, mass: 0.12 },
        at: 1,
        scrub: 'Move the rod',
      },
    ],
  },
  plan({ speed, field, mass }) {
    const tau = slowing(field, mass);
    const far = coast(speed, field, mass);
    const off = far > TRACK;
    // After five time constants less than 1% of the way is left. The tail is squeezed in so it really ends where it should.
    const full = 1 - Math.exp(-5);
    const time = off ? -tau * Math.log(1 - TRACK / far) : 5 * tau;
    const flagged = !off && near(far, FLAG, 0.05);
    const gone = (t: number) => (far * (1 - Math.exp(-t / tau))) / (off ? 1 : full);
    return {
      time,
      at: (t) => ({ t, tau, x: Math.min(TRACK, gone(t)), v: !off && t >= time ? 0 : speed * Math.exp(-t / tau) }),
      sounds: [{ at: 0, play: 'pop', loud: 0.6 }, { at: 0.02, play: 'hum', pitch: 150, loud: 0.5, last: Math.min(time, 2 * tau) }, ...(off ? [{ at: time, play: 'clack' as const }] : [])],
      result: {
        headline: off ? 'It ran off the end of the rails' : flagged ? 'Stopped right at the flag' : `Stopped ${Math.abs(far - FLAG).toFixed(2)} m ${far < FLAG ? 'short' : 'past the flag'}`,
        met: met({ flag: flagged, fast: flagged && speed >= 8 - 1e-9, heavy: flagged && mass >= 0.4 - 1e-9 }),
      },
    };
  },
  rig(stage) {
    table(stage, -4.4, 7.4, { light: -4.05, height: 3.9 });
    const rails = new Rails(stage, { from: -2.7, to: START + TRACK + 0.25, load: LOAD, low: 1.05, high: 3.05 });
    const { middle } = rails;
    const resistor = turned([[0, -0.5], [0.14, -0.48], [0.17, -0.36], [0.13, -0.27], [0.13, 0.27], [0.17, 0.36], [0.14, 0.48], [0, 0.5]], paint('#ead9b8', 0.5));
    resistor.position.set(LOAD, middle, 0);
    const heat = new THREE.MeshStandardMaterial({ color: '#c96a4a', emissive: '#ff5a1c', emissiveIntensity: 0 });
    const bands = [-0.2, -0.04, 0.12].map((y) => prop(new THREE.CylinderGeometry(0.137, 0.137, 0.07, 40), heat, LOAD, middle + y));
    const ohms = new Tag(0.28, { wide: 3.4 }).at(LOAD + 0.05, middle - 0.95, 0.35);
    ohms.text = `${OHMS} Ω`;
    const grams = new Tag(0.28, { wide: 3.4 });
    const goal = flag(START + FLAG, 4.15, TOMATO, -0.3);
    const board = new Board({ at: [5.35, 2.35], size: [3.5, 3], x: { from: 0, to: 4, label: 'time (s)', every: 1 }, y: { from: 0, to: 10, label: 'speed (m/s)', every: 2 } });
    stage.props.add(resistor, ...bands, ohms.mesh, grams.mesh, goal, board.group, post(LOAD, 0, 0, 1.05, 0.05, metal(BRASS)), disc(0.28, 0.08, paint(INK), LOAD, 0.04), block(0.14, 2.4, 0.2, paint(TOMATO), START + TRACK + 0.2, middle, 0));
    const pushes = (x: number, speed: number, field: number) => {
      const at = START + x;
      const drag = ((field * GAP) ** 2 * speed) / OHMS;
      return [
        ...(speed > 0.05 ? [arrow('velocity', at, middle + 0.6, 0.12 + speed * 0.13, 0)] : []),
        ...(drag > 0.03 ? [arrow('induced', at, middle, -0.1 - Math.min(1.3, drag * 0.45), 0, 'BIL')] : []),
      ];
    };
    const all = { left: -4.2, right: 7.25, bottom: -0.65, top: 4.4 };
    return {
      bounds: all,
      trail: [rails.rod],
      draw({ t, x, v: now, tau }, { speed, field, mass }) {
        const amps = (field * GAP * now) / OHMS;
        rails.draw(START + x, field, field * x * 4, t > 0 && now > 0.02 ? Math.min(1.5, 0.35 + amps * 0.4) : 0);
        heat.emissiveIntensity = t > 0 ? Math.min(2, amps * amps * 0.12) : 0;
        const thick = 0.75 + mass * 0.7;
        rails.rod.scale.set(thick, 1, thick);
        grams.text = `${mass.toFixed(2)} kg`;
        grams.at(START + x, 3.62, 0.15);
        board.draw((plot) => {
          const curve = sample((s) => speed * Math.exp(-s / tau), 0, Math.min(4, t));
          if (t > 0) {
            plot.area(curve, '#ffd2c6');
            plot.curve(curve, COBALT);
          }
          if (t <= 4) plot.dot(t, t > 0 ? now : speed);
        });
      },
      readouts: ({ x, v: now }) => [
        { label: 'Speed', value: `${now.toFixed(1)} m/s`, amount: now / 10 },
        { label: 'Distance', value: `${x.toFixed(2)} m`, amount: x / TRACK },
      ],
      forces: ({ x, v: now }, { field }) => pushes(x, now, field),
      views: {
        rod: ({ x, v: now }, { field }) => ({ focus: around(START + x, middle, 2.9), forces: pushes(x, now, field) }),
        whole: ({ x, v: now }, { field }) => ({ focus: { left: -4.1, right: 3.1, bottom: 0, top: 4.4, center: true }, forces: pushes(x, now, field) }),
        graph: () => ({ focus: board.frame, forces: [] }),
      },
    };
  },
});
