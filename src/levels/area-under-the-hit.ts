import * as THREE from 'three';
import { block, Board, COBALT, disc, painted, sample, table, TOMATO } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, prop } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

const MASS = 0.5;
const WANTED = 4;
const SLOW = 1.6;
const [START, FINISH] = [0.75, 8.2];
const NAMES = ['Flat', 'Triangle', 'Half sine'];
const SHOW = { peak: 100, last: 40, shape: 2 };

/** Force as a share of its peak, part of the way through the hit. */
const pulse = (shape: number, s: number) => (s < 0 || s > 1 ? 0 : shape === 0 ? 1 : shape === 1 ? 1 - Math.abs(2 * s - 1) : Math.sin(Math.PI * s));
/** The same, added up from the start. */
const soFar = (shape: number, s: number) => (shape === 0 ? s : shape === 1 ? s < 0.5 ? s * s : 0.5 - (1 - s) ** 2 : (1 - Math.cos(Math.PI * s)) / Math.PI);
/** Impulse in N·s from a peak force in newtons and a duration in milliseconds. */
export const impulse = (peak: number, last: number, shape: number) => (peak * last * [1, 0.5, 2 / Math.PI][shape]!) / 1000;

export default defineLevel({
  id: 'area-under-the-hit',
  title: 'Area under the hit',
  brief: 'A motor kicks a half-kilogram puck that starts at rest. Shape the kick so the puck leaves at 4 m/s.',
  verb: 'Kick',
  overlayLabel: 'Force arrows',
  controls: {
    peak: { label: 'Peak force', symbol: 'F', unit: 'N', min: 10, max: 200, step: 5, start: 60 },
    last: { label: 'Lasts', symbol: 'T', unit: 'ms', min: 5, max: 100, step: 5, start: 20 },
    shape: { label: 'Shape', symbol: '', unit: '', min: 0, max: 2, step: 1, start: 0, names: NAMES },
  },
  goals: [
    { id: 'four', text: 'Send the puck off at 4 m/s' },
    { id: 'triangle', text: 'Do it with a triangle' },
    { id: 'soft', text: 'Do it without ever pushing harder than 50 N' },
  ],
  steps: {
    default: [
      {
        title: 'During the hit',
        text: 'Gravity and the table cancel, so the push is the net force. It rises and falls within a few hundredths of a second, and the puck speeds up the whole time.',
        sheet: ['netForce'],
        math: 'dp = F dt',
        view: 'puck',
        values: SHOW,
        at: 0.2,
        ask: {
          question: '100 N for 20 ms, or 50 N for 40 ms. Which sends the puck off faster?',
          choices: ['The harder hit', 'The longer hit', 'They’re the same'],
          right: 2,
          because: 'Force times time is 2 N·s for both, and that’s what sets the change in momentum.',
        },
      },
      {
        title: 'Add up force times time',
        text: 'When the force keeps changing, add up thin slices. Slide the clock and watch the area fill in. Each slice adds a little momentum.',
        sheet: ['impulse'],
        math: 'J ≈ ∑ F Δt',
        view: 'graph',
        values: SHOW,
        at: 0.3,
        scrub: 'Move the clock',
      },
      {
        title: 'Area is momentum',
        text: 'The puck started at rest, so the whole area becomes *mv*. Reaching 4 m/s with half a kilogram takes 2 N·s, however you deliver it.',
        sheet: ['momentum'],
        math: ['J = Δp = mv', 'J = 0.5(4) = 2  "N·s"'],
        view: 'whole',
        values: { peak: 100, last: 20, shape: 0 },
        at: 0.8,
      },
      {
        title: 'What the shape does',
        text: 'With the same peak and the same time, a triangle has half the area of a rectangle. A half sine has 2/π of it, about 64%.',
        math: ['1/2 F_0 T  "for the triangle"', '∫_0^T F_0 sin{(πt/T)} dt = {2F_0 T}/π'],
        view: 'graph',
        values: { peak: 100, last: 40, shape: 1 },
        at: 1,
      },
    ],
  },
  plan({ peak, last, shape }) {
    const speed = impulse(peak, last, shape) / MASS;
    const hit = near(speed, WANTED, 0.1);
    const roll = 0.9 * speed;
    const glide = Math.min(3.5, (FINISH - START) / Math.max(0.05, roll));
    return {
      time: SLOW + glide,
      // The kick is shown in slow motion. The rest runs at a watchable pace.
      at: (t) => {
        const s = Math.min(1, t / SLOW);
        return { s, on: t > 0 && t < SLOW, force: t < SLOW ? peak * pulse(shape, s) : 0, v: speed * (soFar(shape, s) / soFar(shape, 1)), x: START + 0.12 * s * s + Math.max(0, t - SLOW) * roll };
      },
      sounds: [{ at: 0, play: 'whoosh', last: SLOW, loud: 0.3 + peak / 280 }],
      result: {
        headline: hit ? `It left at ${speed.toFixed(1)} m/s` : `It left at ${speed.toFixed(1)} m/s, ${speed > WANTED ? 'too fast' : 'too slow'}`,
        met: met({ four: hit, triangle: hit && shape === 1, soft: hit && peak <= 50 }),
      },
    };
  },
  rig(stage) {
    table(stage, -1.6, 9.2, { light: 8.6, height: 3.6 });
    const puck = painted([
      [new THREE.CylinderGeometry(0.3, 0.3, 0.26, 56).translate(0, 0.15, 0), TOMATO], [new THREE.CylinderGeometry(0.305, 0.305, 0.05, 56).translate(0, 0.15, 0), CHALK],
      [new THREE.CylinderGeometry(0.12, 0.12, 0.02, 32).translate(0, 0.285, 0), INK],
    ]);
    const pad = block(0.12, 0.34, 0.6, paint(TOMATO, 0.9));
    const ram = prop(new THREE.CylinderGeometry(0.06, 0.06, 1, 24).rotateZ(Math.PI / 2), metal(BRASS));
    const board = new Board({ at: [4.1, 2.75], size: [5.4, 2.9], x: { from: 0, to: 100, label: 'time (ms)', every: 20 }, y: { from: 0, to: 200, label: 'force (N)', every: 50 } });
    stage.props.add(puck, pad, ram, block(1, 0.62, 0.9, paint(INK), -0.95, 0.31), disc(0.2, 0.04, metal(BRASS), -0.95, 0.64), board.group, block(7.4, 0.012, 0.75, paint('#fff7e6', 0.7), 5, 0.006));
    const pushes = (x: number, force: number) => [arrow('gravity', x, 0.15, 0, -0.45), arrow('normal', x, 0.15, 0, 0.45), ...(force > 1 ? [arrow('push', x - 0.3, 0.15, 0.2 + force * 0.0085, 0)] : [])];
    const all = { left: -1.5, right: 9, bottom: -0.7, top: 4.8 };
    return {
      trail: [puck],
      bounds: all,
      draw({ s, on, x }, { peak, last, shape }) {
        puck.position.x = x;
        const reach = on ? x - 0.36 : START - 0.36 + 0.12 * s;
        pad.position.set(reach, 0.2, 0);
        ram.scale.x = reach + 0.5;
        ram.position.set((reach - 0.5) / 2, 0.2, 0);
        board.draw((plot) => {
          const whole = sample((t) => peak * pulse(shape, t / last), 0, last, 60);
          const edge: [number, number][] = shape === 0 ? [[0, 0], [0, peak], [last, peak], [last, 0]] : whole;
          if (s > 0) plot.area(sample((t) => peak * pulse(shape, t / last), 0, last * s, 60), 'rgb(60 95 216 / 0.45)');
          plot.curve(edge, COBALT);
          if (s > 0) plot.text(`${(impulse(peak, last, shape) * (soFar(shape, s) / soFar(shape, 1))).toFixed(2)} N·s`, Math.min(82, Math.max(16, last + 14)), Math.min(185, peak + 12), COBALT);
        });
      },
      readouts: ({ force, v }) => [
        { label: 'Force now', value: `${force.toFixed(0)} N`, amount: force / 200 },
        { label: 'Puck’s speed', value: `${v.toFixed(1)} m/s`, amount: v / 10 },
      ],
      forces: ({ x, force }) => pushes(x, force),
      views: {
        puck: ({ x, force }) => ({ focus: around(x + 0.2, 0.35, 2.2), forces: pushes(x, force) }),
        graph: () => ({ focus: board.frame, forces: [] }),
        whole: ({ x, v }) => ({ focus: { ...all, center: true }, forces: [arrow('momentum', x, 0.15, Math.max(0.05, v * 0.3), 0, 'mv')] }),
      },
    };
  },
});
