import * as THREE from 'three';
import { deg, G, rad } from '../physics/constants.ts';
import { block, Link, table, Tag, TOMATO, v } from '../stage/parts.ts';
import { BRASS, INK, metal, paint, prop, wood } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met } from './kit.ts';

const LENGTH = 5.4;
const START = 4.1;
const STOP = 0.62;
const BOX = 0.62;
/** Sliding friction is a bit weaker than the best static friction can do. */
const KINETIC = 0.8;
const SHOW = { angle: 26, grip: 0.5, mass: 1 };

export const limit = (grip: number) => deg(Math.atan(grip));

export default defineLevel({
  id: 'just-before-it-slips',
  title: 'Just before it slips',
  brief: 'Tilt the ramp as far as friction can hold the block. One degree more and it should slide.',
  verb: 'Let go',
  overlayLabel: 'Force arrows',
  controls: {
    angle: { label: 'Ramp angle', symbol: 'θ', unit: '°', min: 0, max: 50, step: 1, start: 15 },
    grip: { label: 'Grip', symbol: 'μ', unit: '', min: 0.2, max: 1, step: 0.05, start: 0.5 },
    mass: { label: 'Block mass', symbol: 'm', unit: 'kg', min: 1, max: 4, step: 0.5, start: 1 },
  },
  goals: [
    { id: 'edge', text: 'Hold at the last whole degree before it slips' },
    { id: 'heavy', text: 'Do it with a block at least three times heavier' },
    { id: 'steep', text: 'Do it on a ramp of 40° or more' },
  ],
  steps: {
    default: [
      {
        title: 'Three forces, and they cancel',
        text: 'Gravity pulls straight down. The ramp pushes square to its surface. Friction runs up the slope, because down the slope is where the block wants to go.',
        sheet: ['newton'],
        math: '∑ F = 0',
        view: 'block',
        values: { ...SHOW, angle: 15 },
        ask: {
          question: 'The block sits still on the slope. Which way does friction point?',
          choices: ['Up the slope', 'Down the slope', 'There isn’t any'],
          right: 0,
          because: 'Without it the block would slide down, so friction holds it from above.',
        },
      },
      {
        title: 'Split gravity along the slope',
        text: 'One part of gravity presses the block into the ramp. The other part pulls it down the slope. Tilt the ramp and the second part grows.',
        math: ['F_∥ = mg sin θ', 'F_⊥ = mg cos θ'],
        view: 'split',
        values: { ...SHOW, angle: 15 },
      },
      {
        title: 'Friction gives only what’s needed',
        text: 'At 26° gravity pulls harder along the slope, and friction has grown to match. It’s now almost at the most it can do.',
        sheet: ['friction'],
        math: 'F_f = mg sin θ ≤ μ_s mg cos θ',
        view: 'block',
        values: SHOW,
      },
      {
        title: 'The tipping point',
        text: 'Set gravity’s pull along the slope equal to the most friction can give. The mass is on both sides, so it cancels. A heavy block presses harder and gets more grip, exactly enough to hold its extra weight.',
        math: 'mg sin θ = μ_s mg cos θ',
        view: 'split',
        values: SHOW,
      },
      {
        title: 'One number decides',
        text: 'What’s left is only the angle and the grip. For a grip of 0.5 the last angle that holds is 26.6°. Here it is one degree too steep.',
        math: 'tan θ = μ_s',
        view: 'block',
        values: { ...SHOW, angle: 28 },
        at: 0.4,
        scrub: 'Move the block',
      },
    ],
  },
  plan({ angle, grip, mass }) {
    const a = rad(angle);
    const most = limit(grip);
    const holds = angle <= most;
    const pull = G * (Math.sin(a) - KINETIC * grip * Math.cos(a));
    const time = holds ? 0.9 : Math.sqrt((2 * (START - STOP)) / pull);
    const edge = holds && angle + 1 > most;
    return {
      time,
      at: (t) => ({ s: holds ? START : START - 0.5 * pull * t * t, slipping: !holds }),
      sounds: holds ? [{ at: 0, play: 'click' }] : [{ at: 0, play: 'scrape', last: time }, { at: time, play: 'thud', loud: 0.4 + mass / 8 }],
      result: {
        headline: !holds ? `Slipped at ${angle}°` : edge ? `Held at ${angle}°, only just` : `Held at ${angle}° with grip to spare`,
        met: met({ edge, heavy: edge && mass >= 3, steep: edge && angle >= 40 }),
      },
    };
  },
  rig(stage) {
    table(stage, -1, 6.6, { light: 0.3, height: 3 });
    const ramp = new THREE.Group();
    ramp.position.set(0, 0.16, 0);
    const box = block(BOX, BOX, BOX, paint(TOMATO));
    const grit = block(LENGTH - 0.3, 0.02, 0.96, paint('#ffffff', 0.95), LENGTH / 2, 0.065);
    ramp.add(block(LENGTH, 0.12, 1.1, wood(), LENGTH / 2, 0), grit, block(0.14, 0.34, 1.1, paint(INK), STOP - 0.42, 0.18), box);
    const jack = new Link(0.05, metal(BRASS));
    const hinge = prop(new THREE.CylinderGeometry(0.13, 0.13, 1.3, 32).rotateX(Math.PI / 2), metal(BRASS), 0, 0.16, 0);
    const reading = new Tag(0.36);
    stage.props.add(ramp, jack.mesh, hinge, reading.mesh);
    const middle = (angle: number, s: number, up = 0.075 + BOX / 2) => {
      const a = rad(angle);
      return { a, x: s * Math.cos(a) - up * Math.sin(a), y: 0.16 + s * Math.sin(a) + up * Math.cos(a) };
    };
    const friction = (state: { slipping: boolean }, angle: number, grip: number) =>
      state.slipping ? KINETIC * grip * Math.cos(rad(angle)) : Math.sin(rad(angle));
    const pushes = (state: { s: number; slipping: boolean }, { angle, grip }: typeof SHOW, unit: number) => {
      const { a, x, y } = middle(angle, state.s);
      const [n, f] = [Math.cos(a) * unit, friction(state, angle, grip) * unit];
      return [
        arrow('gravity', x, y, 0, -unit),
        arrow('normal', x, y, -Math.sin(a) * n, Math.cos(a) * n),
        arrow('friction', x, y, Math.cos(a) * f, Math.sin(a) * f),
      ];
    };
    return {
      trail: [box],
      bounds: { left: -0.9, right: 6.5, bottom: -0.7, top: 4.5 },
      draw({ s }, { angle, mass }) {
        const size = Math.cbrt(mass) ** 0.6;
        ramp.rotation.z = rad(angle);
        box.scale.setScalar(size);
        box.position.set(s, 0.075 + (BOX / 2) * size, 0);
        const top = middle(angle, 4.9, -0.06);
        jack.set(v(5.1, 0, -0.35), v(top.x, top.y, -0.35));
        reading.text = `${angle}°`;
        reading.at(1.5, 0.3, 0.62);
      },
      readouts(_, { angle, grip, mass }) {
        const [pull, hold] = [mass * G * Math.sin(rad(angle)), grip * mass * G * Math.cos(rad(angle))];
        return [
          { label: 'Pull down the slope', value: `${pull.toFixed(1)} N`, amount: pull / 40 },
          { label: 'Most friction can do', value: `${hold.toFixed(1)} N`, amount: hold / 40 },
        ];
      },
      forces: (state, values) => pushes(state, values, 1.1),
      drag: ({ x, y }) => ({ angle: deg(Math.atan2(y - 0.16, Math.max(x, 0.01))) }),
      views: {
        block: (state, values) => {
          const { x, y } = middle(values.angle, state.s);
          return { focus: around(x, y, 2.8), forces: pushes(state, values, 1) };
        },
        split: (state, values) => {
          const { a, x, y } = middle(values.angle, state.s);
          const [along, into] = [Math.sin(a), Math.cos(a)];
          return {
            focus: around(x, y, 2.8),
            forces: [
              arrow('gravity', x, y, 0, -1),
              arrow('net', x, y, -Math.cos(a) * along, -Math.sin(a) * along, 'mg sin θ'),
              arrow('net', x, y, Math.sin(a) * into, -Math.cos(a) * into, 'mg cos θ'),
            ],
          };
        },
      },
    };
  },
});
