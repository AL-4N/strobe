import * as THREE from 'three';
import { G, rad } from '../physics/constants.ts';
import { COBALT, disc, Link, painted, table, Tag, TOMATO, v } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, post, prop, STEEL } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

const TARGET = 0.6;
const SWING = rad(13);
const SCALE = 2.5;
const HIGH = 4.05;
const [LEFT, RIGHT] = [-1.7, 1.5];
const NAMES = ['Rod', 'Hoop', 'Disk'];
/** Length of the plain pendulum that keeps time with each shape, as a share of its size. */
export const MATCH = [2 / 3, 2, 3 / 2];
const SHOW = { shape: 0, size: 0.9 };

const period = (length: number) => 2 * Math.PI * Math.sqrt(length / G);

export default defineLevel({
  id: 'swing-anything',
  title: 'Swing anything',
  brief: 'On the left is a plain pendulum, 0.6 m long. Hang a rod, a hoop or a disk by its edge and match the beat.',
  verb: 'Swing both',
  overlayLabel: 'Force arrows',
  controls: {
    shape: { label: 'Shape', symbol: '', unit: '', min: 0, max: 2, step: 1, start: 0, names: NAMES },
    size: { label: 'Length or radius', symbol: '', unit: 'm', min: 0.1, max: 1.2, step: 0.01, start: 0.5 },
  },
  goals: [
    { id: 'rod', text: 'Match the beat with a rod' },
    { id: 'hoop', text: 'Match it with a hoop' },
    { id: 'disk', text: 'Match it with a solid disk' },
  ],
  steps: {
    default: [
      {
        title: 'Gravity turns it back',
        text: 'Gravity acts at the center of mass, a distance *d* below the pivot. Pulled to one side, it makes a torque that swings the shape back.',
        sheet: ['torque'],
        math: 'τ = -Mgd sin θ',
        view: 'shape',
        values: SHOW,
        at: 0,
        ask: {
          question: 'A ball on a 0.9 m string, or a uniform rod 0.9 m long. Which swings slower?',
          choices: ['The ball on a string', 'The rod', 'They match'],
          right: 0,
          because: 'All of the ball’s mass is at the far end. Most of the rod’s mass is closer to the pivot, so it swings like something shorter.',
        },
      },
      {
        title: 'Torque against inertia',
        text: 'For small swings, sin θ is close to θ. Then the angle obeys the same equation as a mass on a spring, and the period falls straight out.',
        sheet: ['angularNewton', 'physicalPendulum'],
        math: 'I {d^2 θ}/{dt^2} = -Mgdθ',
        view: 'both',
        values: SHOW,
        at: 0.1,
        scrub: 'Move the clock',
      },
      {
        title: 'The rod',
        text: 'Around its end, a rod has *I = ML²/3* and its center is *L/2* down. It keeps time with a string two thirds as long: 0.6 m for a 0.9 m rod.',
        math: 'I/{Md} = {L^2/3}/{L/2} = {2L}/3',
        view: 'shape',
        values: SHOW,
        at: 0,
      },
      {
        title: 'The hoop',
        text: 'Hung from its rim, a hoop gets *MR²* for its shape and *MR²* more for being off-center. That makes it match a string as long as its whole diameter.',
        sheet: ['parallelAxis'],
        math: ['I = MR^2 + MR^2', 'I/{Md} = {2R^2}/R = 2R'],
        view: 'shape',
        values: { shape: 1, size: 0.3 },
        at: 0,
      },
      {
        title: 'Any shape at all',
        text: 'Find *I* around the pivot and the distance to the center of mass. The mass always cancels, so only the shape and the size are left.',
        sheet: ['pendulum'],
        math: 'ℓ = I/{Md}',
        view: 'both',
        values: { shape: 2, size: 0.4 },
        at: 0.1,
        scrub: 'Move the clock',
      },
    ],
  },
  plan({ shape, size }) {
    const [mine, theirs] = [period(MATCH[shape]! * size), period(TARGET)];
    const ratio = mine / theirs;
    const match = near(ratio, 1, 0.008);
    const shown = match ? theirs : mine;
    return {
      time: 4 * theirs,
      at: (t) => ({ left: SWING * Math.cos((2 * Math.PI * t) / theirs), right: SWING * Math.cos((2 * Math.PI * t) / shown) }),
      sounds: [theirs, shown].flatMap((beat, i) => Array.from({ length: 1 + Math.floor((4 * theirs) / beat) }, (_, n) => ({ at: Math.min(4 * theirs, n * beat), play: 'ping' as const, pitch: i ? 880 : 587, loud: 0.5 }))),
      result: {
        headline: match ? `The ${NAMES[shape]!.toLowerCase()} keeps perfect time` : `The ${NAMES[shape]!.toLowerCase()} takes ${mine.toFixed(2)} s, against ${theirs.toFixed(2)} s`,
        met: met({ rod: match && shape === 0, hoop: match && shape === 1, disk: match && shape === 2 }),
      },
    };
  },
  rig(stage) {
    table(stage, -4.1, 4.1, { light: 3.6, height: 1.9 });
    const steel = metal(STEEL);
    const bob = painted([[new THREE.SphereGeometry(0.17, 40, 28), COBALT], [new THREE.TorusGeometry(0.17, 0.016, 12, 48).rotateX(Math.PI / 2), CHALK]]);
    const string = new Link(0.012, paint(INK, 0.8));
    // Each shape hangs from the origin and is one metre in size, so it can be scaled.
    const shapes = [
      painted([[new THREE.BoxGeometry(0.075, 1, 0.075).translate(0, -0.5, 0), TOMATO]]),
      painted([[new THREE.TorusGeometry(1, 0.055, 22, 96).translate(0, -1, 0), TOMATO]]),
      painted([[new THREE.CylinderGeometry(1, 1, 0.12, 80).rotateX(Math.PI / 2).translate(0, -1, 0), TOMATO], ...[0, 1, 2, 3].map((i): [THREE.BufferGeometry, string] => [new THREE.CylinderGeometry(0.1, 0.1, 0.13, 28).rotateX(Math.PI / 2).translate(0.6 * Math.cos(i * 1.571 + 0.78), -1 + 0.6 * Math.sin(i * 1.571 + 0.78), 0), CHALK])]),
    ];
    const swinging = new THREE.Group();
    swinging.position.set(RIGHT, HIGH, 0);
    swinging.add(...shapes);
    const heart = prop(new THREE.SphereGeometry(0.07, 28, 20), metal(BRASS));
    heart.scale.z = 0.5;
    swinging.add(heart);
    const label = new Tag(0.3).at(RIGHT + 0.95, HIGH - 0.02, 0.1);
    const other = new Tag(0.3).at(LEFT + 0.8, HIGH - 0.02, 0.1);
    other.text = `${TARGET} m`;
    stage.props.add(
      bob, string.mesh, swinging, label.mesh, other.mesh,
      ...[-3.4, 3.4].flatMap((x) => [post(x, -0.5, 0, HIGH + 0.3, 0.06, steel), disc(0.36, 0.08, paint(INK), x, 0.04, -0.5)]),
      prop(new THREE.CylinderGeometry(0.05, 0.05, 7, 20).rotateZ(Math.PI / 2), steel, 0, HIGH + 0.24, -0.5),
      ...[LEFT, RIGHT].flatMap((x) => [prop(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 20).rotateX(Math.PI / 2), metal(BRASS), x, HIGH, -0.2), post(x, -0.5, HIGH - 0.02, HIGH + 0.24, 0.03, steel)]),
    );
    const center = ({ shape, size }: typeof SHOW) => (shape === 0 ? size / 2 : size) * SCALE;
    const pushes = (angle: number, values: typeof SHOW) => {
      const d = center(values);
      const [x, y] = [RIGHT + Math.sin(angle) * d, HIGH - Math.cos(angle) * d];
      return [arrow('gravity', x, y, 0, -0.75, 'Mg'), arrow('normal', RIGHT, HIGH, 0, 0.7, 'F_pivot')];
    };
    const all = { left: -3.8, right: 3.8, bottom: -0.7, top: 4.7 };
    return {
      bounds: all,
      draw({ left, right }, { shape, size }) {
        const [x, y] = [LEFT + Math.sin(left) * TARGET * SCALE, HIGH - Math.cos(left) * TARGET * SCALE];
        bob.position.set(x, y, 0);
        string.set(v(LEFT, HIGH), v(x, y));
        shapes.forEach((one, i) => (one.visible = i === shape));
        shapes[0]!.scale.set(1.6, size * SCALE, 1.6);
        shapes[1]!.scale.set(size * SCALE, size * SCALE, 1);
        shapes[2]!.scale.set(size * SCALE, size * SCALE, 1);
        heart.position.set(0, -center({ shape, size }), 0.07);
        swinging.rotation.z = right;
        label.text = `${size.toFixed(2)} m`;
      },
      readouts: (_, { shape, size }) => [
        { label: `The ${NAMES[shape]!.toLowerCase()}’s swing`, value: `${period(MATCH[shape]! * size).toFixed(2)} s`, amount: period(MATCH[shape]! * size) / 3.2 },
        { label: 'Plain pendulum', value: `${period(TARGET).toFixed(2)} s`, amount: period(TARGET) / 3.2 },
      ],
      forces: ({ right }, values) => pushes(right, values),
      views: {
        shape: ({ right }, values) => {
          const d = center(values);
          return { focus: around(RIGHT + 0.2, HIGH - Math.max(0.9, d) * 0.85, 3.3), forces: [...pushes(right, values), arrow('length', RIGHT, HIGH, Math.sin(right) * d, -Math.cos(right) * d, 'd')] };
        },
        both: ({ right }, values) => ({ focus: { ...all, bottom: 0.2, center: true }, forces: pushes(right, values).slice(0, 1) }),
      },
    };
  },
});
