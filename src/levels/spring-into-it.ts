import * as THREE from 'three';
import { G, rad } from '../physics/constants.ts';
import { slide, Track } from '../physics/track.ts';
import { block, COBALT, Coil, disc, flag, painted, table, TOMATO, v } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, post, ruler, sweep, wood } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near, record } from './kit.ts';

const LEDGE = 1.2;
const SLOPE = rad(32);
const EASE = 1.1;
/** Where the puck sits against the relaxed spring. */
const LOOSE = 1.5;
const FLOOR = 0.3;
const rise = 2 * EASE * (1 - Math.cos(SLOPE));
const track = new Track({ x: 0, y: 0, heading: 0 }, [
  { length: 2.5, curvature: 0 },
  { length: EASE * SLOPE, curvature: 1 / EASE },
  { length: (LEDGE - rise) / Math.sin(SLOPE), curvature: 0 },
  { length: EASE * SLOPE, curvature: -1 / EASE },
  { length: 2.4, curvature: 0 },
]);
const TOP = track.startOf(4);
const SHOW = { squeeze: 0.3, stiffness: 260, mass: 1 };

export const heightReached = (stiffness: number, squeeze: number, mass: number) => (stiffness * squeeze * squeeze) / (2 * mass * G);

export default defineLevel({
  id: 'spring-into-it',
  title: 'Spring into it',
  brief: 'Squeeze the spring, then let the puck go. It should run out of speed exactly at the ledge.',
  verb: 'Release',
  overlayLabel: 'Force arrows',
  controls: {
    squeeze: { label: 'Squeeze', symbol: 'x', unit: 'm', min: 0.05, max: 0.5, step: 0.01, start: 0.15 },
    stiffness: { label: 'Stiffness', symbol: 'k', unit: 'N/m', min: 50, max: 400, step: 10, start: 150 },
    mass: { label: 'Puck mass', symbol: 'm', unit: 'kg', min: 0.5, max: 2.5, step: 0.1, start: 1 },
  },
  every: 0.2,
  goals: [
    { id: 'ledge', text: 'Stop the puck level with the ledge' },
    { id: 'heavy', text: 'Do it with a puck of 2 kg or more' },
    { id: 'gentle', text: 'Do it squeezing 20 cm or less' },
  ],
  steps: {
    default: [
      {
        title: 'Loaded and waiting',
        text: 'The spring pushes the puck with *kx*. Up and down, gravity and the floor cancel, so the spring’s push is the net force.',
        sheet: ['spring'],
        math: 'F_"net" = kx',
        view: 'puck',
        values: SHOW,
        at: 0,
        ask: {
          question: 'Squeeze the spring twice as far. How much more energy does it store?',
          choices: ['The same', 'Twice as much', 'Four times as much'],
          right: 2,
          because: 'You push twice as far, and on average twice as hard.',
        },
      },
      {
        title: 'The push fades as it opens',
        text: 'Slide the puck forward. The force drops steadily to zero as the spring relaxes. The energy it hands over is the average force times the distance.',
        sheet: ['springEnergy'],
        math: 'W = F_"avg" x = 1/2 (kx) x',
        view: 'puck',
        values: SHOW,
        at: 0,
        scrub: 'Move the puck',
      },
      {
        title: 'On the slope',
        text: 'The spring is long gone. The part of gravity along the slope is all that slows the puck down. The slope’s own push does no work, because it is square to the motion.',
        sheet: ['newton'],
        math: 'a = -g sin θ',
        view: 'puck',
        values: SHOW,
        at: 'slope',
      },
      {
        title: 'Spring energy becomes height',
        text: 'There’s no friction, so everything the spring stored ends up as height. The shape of the ramp never comes into it.',
        sheet: ['height'],
        math: '1/2 kx^2 = mgh',
        view: 'all',
        values: SHOW,
        at: 'slope',
        scrub: 'Move the puck',
      },
      {
        title: 'Trading squeeze for stiffness',
        text: 'Squeeze counts twice, stiffness once. Half the squeeze needs four times the stiffness. Double the mass needs double the energy.',
        math: 'h = {kx^2}/{2mg}',
        view: 'all',
        values: { squeeze: 0.18, stiffness: 360, mass: 0.5 },
        at: 0,
      },
    ],
  },
  plan({ squeeze, stiffness, mass }) {
    const height = heightReached(stiffness, squeeze, mass);
    const hit = near(height, LEDGE, 0.05);
    const omega = Math.sqrt(stiffness / mass);
    const push = Math.PI / 2 / omega;
    // A hit is drawn as an exact one, so the puck really does coast to a stop on the edge.
    const speed = Math.sqrt(2 * G * (hit ? LEDGE : height));
    let phase = 'up';
    const glide = record(
      { s: LOOSE, v: speed },
      (rider, dt) => {
        slide(track, rider, dt);
        if (hit && (rider.s >= TOP - 0.02 || rider.v < 0.12)) return false;
        if (rider.v < 0) phase = 'back';
        return !(rider.s > track.length - 0.35 || (phase === 'back' && rider.s < LOOSE));
      },
      8,
    );
    const slopeAt = track.startOf(2) + 0.25;
    let slope = push;
    for (let t = 0; t < glide.time && glide.at(t).s < slopeAt; t += 0.01) slope = push + t;
    const over = height > LEDGE;
    return {
      time: push + glide.time,
      marks: { slope },
      at: (t) => (t < push ? { s: LOOSE - squeeze * Math.cos(omega * t), v: squeeze * omega * Math.sin(omega * t), x: squeeze * Math.cos(omega * t) } : { ...glide.at(t - push), x: 0 }),
      sounds: [{ at: 0, play: 'twang', loud: 0.4 + squeeze }],
      result: {
        headline: hit ? 'Stopped right at the ledge' : over ? `Still doing ${Math.sqrt(2 * G * (height - LEDGE)).toFixed(1)} m/s at the ledge` : `Turned back at ${height.toFixed(2)} m, ${(LEDGE - height).toFixed(2)} m short`,
        met: met({ ledge: hit, heavy: hit && mass >= 2 - 1e-6, gentle: hit && squeeze <= 0.2 + 1e-6 }),
      },
    };
  },
  rig(stage) {
    table(stage, -1.3, 8.1, { light: 7.3, height: 3.4 });
    const world = new THREE.Group();
    world.position.y = FLOOR;
    const path = Array.from({ length: 261 }, (_, i) => {
      const { x, y, heading } = track.at((i / 260) * track.length);
      return { x, y, z: 0, heading };
    });
    const timber = wood('#e7bf87', '#a06a35', 3);
    timber.side = THREE.DoubleSide;
    const lip = (z: number): [number, number][] => [[z - 0.03, -0.14], [z + 0.03, -0.14], [z + 0.03, 0.05], [z - 0.03, 0.05]];
    const enamel = paint(CHALK);
    enamel.side = THREE.DoubleSide;
    world.add(sweep(path, [[-0.32, -0.12], [0.32, -0.12], [0.32, 0], [-0.32, 0]], timber), sweep(path, lip(-0.34), enamel), sweep(path, lip(0.34), enamel));
    for (const s of [0.2, 2.2, 3.9, TOP + 0.3, track.length - 0.25]) {
      const { x, y } = track.at(s);
      world.add(post(x, 0, -FLOOR, y - 0.1, 0.05, paint(INK)));
    }
    const wall = block(0.16, 0.62, 0.72, paint(INK), 0.08, 0.28);
    const end = track.at(track.length);
    const spring = new Coil(0.15, 9, metal(BRASS), 0.022);
    const puck = painted([
      [new THREE.CylinderGeometry(0.24, 0.24, 0.24, 48).translate(0, 0.14, 0), TOMATO],
      [new THREE.CylinderGeometry(0.245, 0.245, 0.05, 48).translate(0, 0.14, 0), CHALK],
      [new THREE.CylinderGeometry(0.1, 0.1, 0.02, 32).translate(0, 0.262, 0), INK],
    ]);
    const mark = flag(track.at(TOP).x, 1.0, COBALT, -0.42);
    mark.position.y = LEDGE;
    const scale = ruler(2);
    scale.position.set(-0.75, 0, 0);
    world.add(wall, block(0.12, 0.4, 0.7, paint(TOMATO, 0.9), end.x - 0.02, end.y + 0.15), spring.mesh, puck, mark, scale, disc(0.22, 0.07, paint(INK), -0.75, -FLOOR + 0.035));
    stage.props.add(world);

    const spot = (s: number) => {
      const { x, y, heading } = track.at(s);
      return { x: x - 0.14 * Math.sin(heading), y: y + FLOOR + 0.14 * Math.cos(heading), heading };
    };
    const pushes = ({ s, x: open }: { s: number; x: number }, { stiffness, mass }: typeof SHOW) => {
      const { x, y, heading } = spot(s);
      const unit = 0.6;
      return [
        arrow('gravity', x, y, 0, -unit),
        arrow('normal', x, y, -Math.sin(heading) * Math.cos(heading) * unit, Math.cos(heading) ** 2 * unit),
        arrow('spring', x, y, Math.min(1.4, ((stiffness * open) / (mass * G)) * 0.18), 0),
      ];
    };
    const all = { left: -1.2, right: 7.9, bottom: -0.7, top: 3.2 };
    return {
      trail: [puck],
      clear: ({ x: open }) => open < 0.02,
      bounds: all,
      draw({ s, x: open }, { mass }) {
        const { x, y, heading } = track.at(s);
        puck.position.set(x, y, 0);
        puck.rotation.z = heading;
        puck.scale.setScalar(Math.cbrt(mass) ** 0.6);
        spring.set(v(0.16, 0.16), v(LOOSE - open - 0.26 * Math.cbrt(mass) ** 0.6, 0.16));
      },
      readouts({ v: speed, x: open }, { stiffness, mass }) {
        const [stored, moving] = [0.5 * stiffness * open * open, 0.5 * mass * speed * speed];
        return [
          { label: 'In the spring', value: `${stored.toFixed(1)} J`, amount: stored / 50 },
          { label: 'In motion', value: `${moving.toFixed(1)} J`, amount: moving / 50 },
        ];
      },
      forces: pushes,
      drag: ({ x }) => ({ squeeze: LOOSE - x }),
      views: {
        puck: (state, values) => {
          const { x, y } = spot(state.s);
          return { focus: around(x + 0.1, y, 2.3), forces: pushes(state, values) };
        },
        all: () => ({ focus: { ...all, center: true }, forces: [] }),
      },
    };
  },
});
