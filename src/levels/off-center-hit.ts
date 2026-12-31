import * as THREE from 'three';
import { COBALT, disc, painted, table, TOMATO } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, post, prop, wood } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met } from './kit.ts';

/** A rod 1 m long with a mass of 1 kg. */
const SCALE = 3;
const HALF = 0.5 * SCALE;
const MIDDLE = 2.15;
const STARTX = 0.6;
const SWING = 0.45;
const SHOW = { hit: 0.17, blow: 1.5 };

export function struck(hit: number, blow: number) {
  const slide = blow;
  const spin = 12 * blow * hit;
  return { slide, spin, far: slide - spin / 2, near: slide + spin / 2 };
}

export default defineLevel({
  id: 'off-center-hit',
  title: 'Off-center hit',
  brief: 'A rod floats with gravity switched off. Choose where the hammer strikes, and watch what the far end does.',
  verb: 'Strike',
  overlayLabel: 'Speed of each part',
  every: 0.22,
  pace: 0.8,
  controls: {
    hit: { label: 'Hit height', symbol: 'h', unit: 'm', min: 0, max: 0.5, step: 0.01, start: 0.3 },
    blow: { label: 'Strength', symbol: 'J', unit: 'N·s', min: 0.5, max: 3, step: 0.1, start: 1.5 },
  },
  goals: [
    { id: 'slide', text: 'Make it slide away without spinning' },
    { id: 'still', text: 'Make the bottom end stay still at first' },
    { id: 'kick', text: 'Make the bottom kick back faster than the middle moves forward' },
  ],
  steps: {
    default: [
      {
        title: 'One hit, two jobs',
        text: 'The hammer gives the rod momentum, so its center moves off. Because it hits above the center, it also gives the rod spin.',
        sheet: ['impulse', 'angularImpulse'],
        math: 'v = J/M,  ω = {Jh}/I',
        view: 'hit',
        values: { hit: 0.35, blow: 1.5 },
        at: 'hit',
        ask: {
          question: 'You hit just as hard, but off-center. How fast does the rod’s middle move now?',
          choices: ['Slower, since some goes into spin', 'Just as fast', 'Faster'],
          right: 1,
          because: 'The momentum depends only on the impulse, wherever it lands. The spin comes on top of that.',
        },
      },
      {
        title: 'The sliding part',
        text: 'Hit it dead center and that’s all there is. Every part of the rod moves forward at the same speed.',
        math: 'h = 0  "so"  ω = 0',
        view: 'rod',
        values: { hit: 0, blow: 1.5 },
        at: 'after',
      },
      {
        title: 'Add the spinning part',
        text: 'Spin carries the top forward and the bottom backward, more the farther out you go. Add that to the slide and each part has its own speed.',
        sheet: ['rolling'],
        math: 'v_"bottom" = v - ω L/2',
        view: 'rod',
        values: { hit: 0.35, blow: 1.5 },
        at: 'after',
      },
      {
        title: 'Where they cancel',
        text: 'Hit a sixth of the rod’s length above the middle, and the backward spin at the bottom exactly undoes the slide.',
        math: 'J/M = {12Jh}/{ML^2} L/2  "so"  h = L/6',
        view: 'rod',
        values: SHOW,
        at: 'after',
        scrub: 'Move the clock',
      },
      {
        title: 'Why a bat has a sweet spot',
        text: 'Hold a bat at one end and hit the ball at the matching point, and the handle doesn’t jerk in your hands. Hit anywhere else and it stings. On an even rod like this one, that point is two thirds of the way along.',
        math: 'L/2 + L/6 = 2/3 L',
        view: 'whole',
        values: SHOW,
        at: 0.5,
      },
    ],
  },
  plan({ hit, blow }) {
    const { slide, spin, far } = struck(hit, blow);
    const go = Math.min(3.2, 6.1 / (slide * SCALE * 0.5));
    const still = Math.abs(far / slide) <= 0.045;
    return {
      time: SWING + go,
      marks: { hit: SWING, after: SWING + 0.01 },
      at: (t) => {
        const s = Math.max(0, t - SWING) * 0.5;
        return { hammer: Math.min(1, t / SWING), x: slide * s, turn: spin * s, gone: t > SWING };
      },
      sounds: [{ at: SWING, play: 'clack', loud: 0.4 + blow / 5 }],
      result: {
        headline: still ? 'The bottom end stayed put' : hit === 0 ? 'A clean slide, no spin' : far > 0 ? `The bottom started forward at ${far.toFixed(1)} m/s` : `The bottom kicked back at ${(-far).toFixed(1)} m/s`,
        met: met({ slide: hit === 0, still, kick: far < -slide }),
      },
    };
  },
  rig(stage) {
    table(stage, -1.5, 8.2, { light: 7.6, height: 3.4 });
    const rod = painted([
      [new THREE.CylinderGeometry(0.1, 0.1, 2 * HALF, 40), COBALT],
      [new THREE.CylinderGeometry(0.106, 0.106, 0.08, 40), CHALK],
      [new THREE.SphereGeometry(0.15, 32, 20).translate(0, -HALF, 0), TOMATO],
      [new THREE.SphereGeometry(0.1, 32, 20).translate(0, HALF, 0), COBALT],
    ]);
    const hammer = new THREE.Group();
    hammer.add(prop(new THREE.CylinderGeometry(0.15, 0.15, 0.42, 36).rotateZ(Math.PI / 2), metal(BRASS), -0.21, 0), prop(new THREE.CylinderGeometry(0.045, 0.045, 1.3, 20).rotateX(Math.PI / 2), wood('#8a5a34', '#4d2d16'), -0.22, 0, -0.7));
    const mark = new THREE.Group();
    mark.add(post(0, 0, 0, MIDDLE - HALF - 0.17, 0.02, metal(BRASS)), disc(0.2, 0.05, paint(INK), 0, 0.025), prop(new THREE.ConeGeometry(0.06, 0.12, 20), paint(TOMATO), 0, MIDDLE - HALF - 0.2));
    mark.position.set(STARTX, 0, 0);
    stage.props.add(rod, hammer, mark);
    /** A point on the rod, `up` scene metres above its middle when it stands straight. */
    const spot = (x: number, turn: number, up: number) => ({ x: STARTX + x * SCALE + Math.sin(turn) * up, y: MIDDLE + Math.cos(turn) * up });
    const speeds = ({ x, turn, gone }: { x: number; turn: number; gone: boolean }, { hit, blow }: typeof SHOW) => {
      if (!gone) return [];
      const { slide, spin } = struck(hit, blow);
      return [HALF, HALF / 2, 0, -HALF / 2, -HALF].flatMap((up, i) => {
        const at = spot(x, turn, up);
        const along = (spin * up) / SCALE;
        const [dx, dy] = [(slide + along * Math.cos(turn)) * 0.32, -along * Math.sin(turn) * 0.32];
        return Math.hypot(dx, dy) > 0.03 ? [arrow('velocity', at.x, at.y, dx, dy, i === 2 ? 'v' : '')] : [];
      });
    };
    const all = { left: -1.3, right: 8, bottom: -0.7, top: 4.3 };
    return {
      trail: [rod],
      bounds: all,
      draw({ hammer: swing, x, turn, gone }, { hit }) {
        const at = spot(x, turn, 0);
        rod.position.set(at.x, at.y, 0);
        rod.rotation.z = -turn;
        hammer.position.set(STARTX - 0.1 - (gone ? 0.02 : (1 - swing ** 2) * 1.1), MIDDLE + hit * SCALE, 0);
      },
      readouts: (_, { hit, blow }) => {
        const { slide, spin } = struck(hit, blow);
        return [
          { label: 'Middle’s speed', value: `${slide.toFixed(1)} m/s`, amount: slide / 3 },
          { label: 'Spin', value: `${spin.toFixed(1)} rad/s`, amount: spin / 18 },
        ];
      },
      forces: speeds,
      drag: ({ y }) => ({ hit: (y - MIDDLE) / SCALE }),
      views: {
        hit: (_, { hit, blow }) => ({
          focus: around(STARTX + 0.2, MIDDLE + 0.4, 3.4),
          forces: [arrow('push', STARTX - 0.1, MIDDLE + hit * SCALE, 0.4 + blow * 0.35, 0, 'J'), arrow('length', STARTX - 0.3, MIDDLE, 0, hit * SCALE, 'h')],
        }),
        rod: (state, values) => ({ focus: around(STARTX + state.x * SCALE + 0.4, MIDDLE, 3.9), forces: speeds(state, values) }),
        whole: (state, values) => ({ focus: { ...all, center: true }, forces: speeds(state, values) }),
      },
    };
  },
});
