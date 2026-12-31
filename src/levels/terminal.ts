import * as THREE from 'three';
import { G } from '../physics/constants.ts';
import { Board, disc, painted, sample, table, TOMATO } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, post, prop, ruler } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

const RECORDED = 4.9;
const DROP = 10;
const SCALE = 0.42;
const FLOOR = 0.25;
const TIME = 2.4;
const SHOW = { mass: 0.5, drag: 1 };

export const terminal = (mass: number, drag: number) => (mass * G) / drag;
/** Speed and distance fallen from rest with drag proportional to speed. */
export function falling(mass: number, drag: number, t: number) {
  const top = terminal(mass, drag);
  const tau = mass / drag;
  const fade = Math.exp(-t / tau);
  return { v: top * (1 - fade), d: top * (t - tau * (1 - fade)) };
}

export default defineLevel({
  id: 'terminal',
  title: 'Terminal',
  brief: 'The dotted line is a fall somebody else recorded. Choose a mass and a drag that fall the same way.',
  verb: 'Drop',
  overlayLabel: 'Force arrows',
  every: 0.2,
  controls: {
    mass: { label: 'Mass', symbol: 'm', unit: 'kg', min: 0.1, max: 2, step: 0.05, start: 1 },
    drag: { label: 'Drag', symbol: 'b', unit: 'kg/s', min: 0.2, max: 5, step: 0.05, start: 3 },
  },
  goals: [
    { id: 'match', text: 'Match the recorded fall' },
    { id: 'heavy', text: 'Match it with a mass of 1.5 kg or more' },
    { id: 'double', text: 'Level off at exactly twice the recorded speed' },
  ],
  steps: {
    default: [
      {
        title: 'At first, only gravity',
        text: 'Drag grows with speed, so at the instant of release there isn’t any. The acceleration starts out at the full 9.8 m/s².',
        sheet: ['newton'],
        math: 'm {dv}/{dt} = mg - bv',
        view: 'ball',
        values: SHOW,
        at: 0.02,
        ask: {
          question: 'Later it falls at a steady speed. What is the net force on it then?',
          choices: ['Downward', 'Upward', 'Zero'],
          right: 2,
          because: 'Steady velocity means no acceleration. It’s still moving, but drag has caught up with gravity.',
        },
      },
      {
        title: 'Drag catches up',
        text: 'Slide the clock. As the speed rises, *bv* grows until it matches *mg*. From then on the copies are evenly spaced.',
        math: 'bv = mg  "so"  a = 0',
        view: 'ball',
        values: SHOW,
        at: 0.25,
        scrub: 'Move the clock',
      },
      {
        title: 'The slope is the acceleration',
        text: 'The line starts with slope *g* and flattens. Set the acceleration to zero in the equation and you get the speed it levels off at.',
        math: 'v_t = {mg}/b',
        view: 'graph',
        values: SHOW,
        at: 1,
      },
      {
        title: 'Solving it',
        text: 'Separate the variables, integrate from rest, and you get an exponential. After one time constant *τ* the ball is at 63% of its final speed.',
        math: ['∫ {dv}/{g - {bv}/m} = ∫ dt', 'v = v_t (1 - e^{-t/τ}),  τ = m/b'],
        view: 'graph',
        values: SHOW,
        at: 0.21,
        scrub: 'Move the clock',
      },
      {
        title: 'Only the ratio matters',
        text: 'Both the final speed and the time constant depend on *m* divided by *b*. Triple both and the fall is exactly the same.',
        math: 'v_t = {mg}/b = gτ',
        view: 'graph',
        values: { mass: 1.5, drag: 3 },
        at: 1,
      },
    ],
  },
  plan({ mass, drag }) {
    const top = terminal(mass, drag);
    const same = near(top, RECORDED, 0.08);
    let time = TIME;
    for (let t = 0; t < TIME; t += 0.01) if (falling(mass, drag, t).d >= DROP) { time = t; break; }
    return {
      time,
      at: (t) => ({ t, ...falling(mass, drag, t) }),
      sounds: [{ at: 0, play: 'whoosh', last: time, loud: 0.7 }],
      result: {
        headline: same ? 'That’s the same fall' : `Levels off at ${top.toFixed(1)} m/s. The recording levels off at ${RECORDED}`,
        met: met({ match: same, heavy: same && mass >= 1.5 - 1e-6, double: near(top, 2 * RECORDED, 0.15) }),
      },
    };
  },
  rig(stage) {
    table(stage, -1.9, 7.6, { light: 7, height: 3.5 });
    const top = FLOOR + DROP * SCALE;
    const weight = painted([[new THREE.SphereGeometry(0.17, 40, 28), TOMATO], [new THREE.TorusGeometry(0.17, 0.016, 12, 48).rotateX(Math.PI / 2), CHALK]]);
    // A paper cone, like the coffee filters dropped in a lab. More drag, wider cone.
    const cone = painted([
      [new THREE.LatheGeometry([[0, 0], [0.12, 0], [0.36, 0.2], [0.35, 0.215], [0.11, 0.02], [0, 0.02]].map(([r, y]) => new THREE.Vector2(r, y)), 48), '#fffaf0'],
      [new THREE.TorusGeometry(0.355, 0.012, 10, 60).rotateX(Math.PI / 2).translate(0, 0.207, 0), INK],
    ], 0.8);
    (cone.material as THREE.Material).side = THREE.DoubleSide;
    const scale = ruler(DROP / 2);
    scale.scale.setScalar((DROP * SCALE) / 5);
    scale.position.set(-1.25, FLOOR, -0.2);
    scale.children[0]!.scale.x = 1;
    const board = new Board({ at: [4.5, 2.5], size: [4.8, 3.3], x: { from: 0, to: TIME, label: 'time (s)', every: 0.5 }, y: { from: 0, to: 12, label: 'speed (m/s)', every: 3 } });
    stage.props.add(
      weight, cone, board.group, post(-0.75, -0.5, 0, top + 0.45, 0.04, metal(BRASS)), prop(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 16).rotateZ(Math.PI / 2), metal(BRASS), -0.37, top + 0.42, -0.5),
      disc(0.3, 0.07, paint(INK), -0.75, 0.035, -0.5), disc(0.6, 0.16, paint('#fff7e6', 0.9), 0, 0.08),
    );
    const pair = (d: number, v: number, { mass, drag }: typeof SHOW) => {
      const y = top - d * SCALE;
      const ratio = (drag * v) / (mass * G);
      return [arrow('gravity', 0, y, 0, -0.8), ...(ratio > 0.02 ? [arrow('drag', 0, y, 0, 0.8 * ratio)] : [])];
    };
    return {
      trail: [weight, cone],
      bounds: { left: -1.7, right: 7.3, bottom: -0.7, top: 5.1 },
      draw({ t, d }, values) {
        const { mass, drag } = values;
        const y = top - d * SCALE;
        const size = Math.cbrt(mass / 0.7);
        weight.position.set(0, y, 0);
        weight.scale.setScalar(size);
        cone.position.set(0, y + 0.1 * size, 0);
        cone.scale.set(0.45 + drag * 0.32, 1, 0.45 + drag * 0.32);
        board.draw((plot) => {
          plot.curve(sample((s) => falling(SHOW.mass, SHOW.drag, s).v, 0, TIME), INK, { dash: true, width: 8 });
          if (t > 0) plot.curve(sample((s) => Math.min(12.5, falling(mass, drag, s).v), 0, t), TOMATO, { width: 8 });
          if (t > 0 && falling(mass, drag, t).v < 12) plot.dot(t, falling(mass, drag, t).v);
        });
      },
      readouts: ({ v }, { mass, drag }) => [
        { label: 'Speed', value: `${v.toFixed(1)} m/s`, amount: v / 12 },
        { label: 'Drag force', value: `${(drag * v).toFixed(1)} N`, amount: (drag * v) / (mass * G) },
      ],
      forces: ({ d, v }, values) => pair(d, v, values),
      views: {
        ball: ({ d, v }, values) => ({ focus: around(0.2, top - d * SCALE, 2.7), forces: pair(d, v, values) }),
        graph: () => ({ focus: board.frame, forces: [] }),
      },
    };
  },
});
