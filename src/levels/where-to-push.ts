import * as THREE from 'three';
import { G, rad } from '../physics/constants.ts';
import { ForceLayer } from '../stage/arrows.ts';
import { block, table } from '../stage/parts.ts';
import { BRASS, INK, metal, paint, prop, wood } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, record } from './kit.ts';

const LENGTH = 1.2;
const MASS = 4;
/** Scene metres per metre of door. */
const SCALE = 3.4;
const HINGE = { x: 0, y: 0.42 };
const OPEN = rad(100);
const SHOW = { force: 24, distance: 1.2, angle: 90 };

/** Torque needed to start lifting the door from flat. */
export const NEEDED = (MASS * G * LENGTH) / 2;
export const torque = (force: number, distance: number, angle: number) => force * distance * Math.sin(rad(angle));

export default defineLevel({
  id: 'where-to-push',
  title: 'Where to push',
  brief: 'A heavy cellar door lies flat, hinged on the left. Choose where to pull, which way and how hard.',
  verb: 'Pull',
  overlayLabel: 'Force arrows',
  controls: {
    force: { label: 'Pull', symbol: 'F', unit: 'N', min: 5, max: 60, step: 1, start: 25 },
    distance: { label: 'From hinge', symbol: 'r', unit: 'm', min: 0.1, max: 1.2, step: 0.05, start: 0.6 },
    angle: { label: 'Pull angle', symbol: 'θ', unit: '°', min: 10, max: 90, step: 5, start: 90 },
  },
  goals: [
    { id: 'open', text: 'Open the door' },
    { id: 'least', text: 'Open it with the smallest pull that works' },
    { id: 'slant', text: 'Open it while pulling at 45° or less' },
  ],
  steps: {
    default: [
      {
        title: 'What holds it shut',
        text: 'Gravity acts at the middle of the door, 0.6 m from the hinge. That makes a torque of 23.5 N·m, and your pull has to beat it.',
        sheet: ['torque'],
        math: 'τ_g = mg L/2',
        view: 'weight',
        values: SHOW,
        ask: {
          question: 'The door weighs 39 N. Could you lift it by pulling with less than 39 N?',
          choices: ['Yes', 'No'],
          right: 0,
          because: 'The hinge carries part of the weight. Pull twice as far out as the middle and you need only half.',
        },
      },
      {
        title: 'Pull at the far edge',
        text: 'Torque is force times distance from the hinge. The edge is as far as you can get, so it takes the least force.',
        math: ['FL = mg L/2', 'F = 1/2 mg'],
        view: 'door',
        values: SHOW,
      },
      {
        title: 'Only the square-on part turns it',
        text: 'Pull at a slant and only part of the force is square to the door. The rest just tugs on the hinge.',
        sheet: ['torque'],
        math: 'F = τ_g/{r sin θ}',
        view: 'handle',
        values: { force: 34, distance: 1.2, angle: 45 },
      },
      {
        title: 'Easier once it’s moving',
        text: 'As the door swings up through an angle *φ*, its weight hangs closer to the hinge line, so gravity’s torque shrinks. The first moment is the hardest.',
        sheet: ['angularNewton'],
        math: 'τ_g = mg L/2 cos φ',
        view: 'weight',
        values: SHOW,
        at: 0.6,
        scrub: 'Swing the door',
      },
    ],
  },
  plan({ force, distance, angle }) {
    const pull = torque(force, distance, angle);
    const lifts = pull >= NEEDED;
    const inertia = (MASS * LENGTH * LENGTH) / 3;
    const swing = record(
      { open: 0, spin: 0 },
      (state, dt) => {
        state.spin += ((pull - NEEDED * Math.cos(state.open)) / inertia - 1.6 * state.spin + 0.02) * dt;
        state.open += state.spin * dt;
        return state.open < OPEN;
      },
      7,
    );
    return {
      time: lifts ? swing.time : 0.9,
      at: (t) => (lifts ? { open: swing.at(t).open } : { open: 0.012 * Math.sin(t * 9) ** 2 * Math.min(1, pull / NEEDED) }),
      sounds: lifts ? [{ at: 0, play: 'scrape', last: swing.time, loud: 0.6 }, { at: swing.time, play: 'thud' }] : [{ at: 0.1, play: 'thud', loud: 0.35 }],
      result: {
        headline: lifts ? `Open, with ${force} N` : `${pull.toFixed(1)} N·m isn’t enough to lift it`,
        met: met({ open: lifts, least: lifts && force <= Math.ceil(NEEDED / LENGTH), slant: lifts && angle <= 45 }),
      },
    };
  },
  rig(stage) {
    table(stage, -1.5, 5.3, { light: -0.9, height: 3.2, depth: 2.4 });
    const dark = paint('#2b2342', 0.95);
    const timber = wood('#8a5a34', '#4d2d16');
    const long = LENGTH * SCALE;
    stage.props.add(
      block(long, 0.1, 1.3, dark, long / 2, 0.06),
      block(long + 0.3, 0.36, 0.16, timber, long / 2, 0.18, 0.78), block(long + 0.3, 0.36, 0.16, timber, long / 2, 0.18, -0.78),
      block(0.16, 0.36, 1.4, timber, -0.08, 0.18), block(0.16, 0.36, 1.4, timber, long + 0.08, 0.18),
    );
    const door = new THREE.Group();
    door.position.set(HINGE.x, HINGE.y, 0);
    const planks = wood('#e2b77c', '#a8713a');
    for (let i = 0; i < 5; i++) door.add(block(long, 0.11, 0.27, planks, long / 2, 0, (i - 2) * 0.28));
    for (const x of [0.6, long - 0.6]) door.add(block(0.2, 0.05, 1.36, paint(INK), x, 0.07));
    const ring = prop(new THREE.TorusGeometry(0.12, 0.028, 14, 40), metal(BRASS));
    door.add(ring);
    stage.props.add(door, prop(new THREE.CylinderGeometry(0.075, 0.075, 1.5, 24).rotateX(Math.PI / 2), metal(BRASS), HINGE.x, HINGE.y, 0));
    // The pull is part of the scene, not of the extra layer.
    const rope = new ForceLayer(stage.props, 10);
    const along = (open: number, r: number) => ({ x: HINGE.x + r * SCALE * Math.cos(open), y: HINGE.y + r * SCALE * Math.sin(open) });
    const pull = (open: number, { force, distance, angle }: typeof SHOW) => {
      const { x, y } = along(open, distance);
      const way = open + rad(angle);
      return arrow('push', x + 0.06, y + 0.15, Math.cos(way) * force * 0.045, Math.sin(way) * force * 0.045);
    };
    const gravity = (open: number) => {
      const { x, y } = along(open, LENGTH / 2);
      return arrow('gravity', x, y, 0, -MASS * G * 0.03);
    };
    return {
      bounds: { left: -1.4, right: 5.1, bottom: -0.7, top: 4.1 },
      draw({ open }, values) {
        door.rotation.z = open;
        ring.position.set(values.distance * SCALE, 0.16, 0);
        rope.draw([pull(open, values)], 0.045);
      },
      readouts: ({ open }, { force, distance, angle }) => [
        { label: 'Your torque', value: `${torque(force, distance, angle).toFixed(1)} N·m`, amount: torque(force, distance, angle) / 72 },
        { label: 'Its weight’s', value: `${(NEEDED * Math.cos(open)).toFixed(1)} N·m`, amount: (NEEDED * Math.cos(open)) / 72, signed: false },
      ],
      forces: ({ open }) => [gravity(open)],
      drag: ({ x }) => ({ distance: (x - HINGE.x) / SCALE }),
      views: {
        weight: ({ open }) => ({ focus: around(2, 1 + open, 3.4), forces: [gravity(open), arrow('length', HINGE.x, HINGE.y + 0.3, along(open, LENGTH / 2).x, along(open, LENGTH / 2).y - HINGE.y, 'L/2')] }),
        door: ({ open }, values) => ({
          focus: around(2.2, 1.1, 3.6),
          forces: [pull(open, values), gravity(open), arrow('length', HINGE.x, HINGE.y + 0.3, along(open, values.distance).x, along(open, values.distance).y - HINGE.y, 'r')],
        }),
        handle: ({ open }, values) => {
          const one = pull(open, values);
          const [dx, dy] = one.by;
          return { focus: around(one.x + 0.2, one.y + 0.4, 2.4), forces: [one, arrow('net', one.x, one.y, 0, dy, 'F sin θ'), arrow('net', one.x, one.y, dx, 0, 'F cos θ')] };
        },
      },
    };
  },
});
