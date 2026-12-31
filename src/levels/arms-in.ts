import * as THREE from 'three';
import { block, COBALT, disc, Link, painted, table, TOMATO, v } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, prop, turned } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near, record } from './kit.ts';

const BODY = 0.3;
const OUT = 0.7;
const SPIN = 2;
const SHOULDER = 2.1;
const SCALE = 1.7;
const SHOW = { reach: 0.25, mass: 1 };

/** Rotational inertia of the skater plus a weight in each hand, in kg·m². */
export const inertia = (mass: number, reach: number) => BODY + 2 * mass * reach * reach;
export const finalSpin = (mass: number, reach: number) => (SPIN * inertia(mass, OUT)) / inertia(mass, reach);

export default defineLevel({
  id: 'arms-in',
  title: 'Arms in',
  brief: 'The skater spins at 2 radians a second with both weights 0.7 m out. Choose where the arms end up.',
  verb: 'Move arms',
  overlayLabel: 'Pull on the weights',
  controls: {
    reach: { label: 'Arms end at', symbol: 'r', unit: 'm', min: 0.1, max: 1.4, step: 0.01, start: 0.5 },
    mass: { label: 'Each weight', symbol: 'm', unit: 'kg', min: 0.5, max: 3, step: 0.5, start: 1 },
  },
  goals: [
    { id: 'three', text: 'End up spinning three times as fast' },
    { id: 'five', text: 'End up spinning five times as fast' },
    { id: 'half', text: 'End up at half the speed' },
  ],
  steps: {
    default: [
      {
        title: 'The arms only pull inward',
        text: 'Each weight goes in a circle because the arm pulls it toward the axis. That pull aims straight at the axis, so it has no lever arm and makes no torque.',
        sheet: ['torque', 'angularImpulse'],
        math: 'τ = 0  "so"  ΔL = 0',
        view: 'weight',
        values: SHOW,
        at: 0,
        ask: {
          question: 'The skater pulls both weights in. Nobody touches the skater. What happens to the angular momentum?',
          choices: ['It grows', 'It shrinks', 'It stays the same'],
          right: 2,
          because: 'Only a torque from outside can change it, and there isn’t one.',
        },
      },
      {
        title: 'Easier to turn',
        text: 'Rotational inertia depends on distance squared. Bring the weights from 0.7 m to 0.25 m and it drops to a third.',
        sheet: ['inertia'],
        math: 'I = I_0 + 2mr^2',
        view: 'whole',
        values: SHOW,
        at: 0.45,
        scrub: 'Move the clock',
      },
      {
        title: 'So the spin has to rise',
        text: 'Angular momentum is inertia times spin, and it can’t change. A third of the inertia means three times the spin.',
        sheet: ['angularMomentum'],
        math: 'I_1 ω_1 = I_2 ω_2',
        view: 'whole',
        values: SHOW,
        at: 1,
      },
      {
        title: 'Where the extra energy comes from',
        text: 'The spinning skater has more kinetic energy than before. The arms had to pull the weights inward against their tendency to fly off, and that pull did work.',
        sheet: ['spinEnergy'],
        math: 'K = 1/2 Iω^2 = L^2/{2I}',
        view: 'weight',
        values: SHOW,
        at: 0,
      },
    ],
  },
  plan({ reach, mass }) {
    const ratio = finalSpin(mass, reach) / SPIN;
    const armAt = (t: number) => OUT + (reach - OUT) * THREE.MathUtils.smoothstep(t, 1.2, 2.4);
    const spin = record({ turn: 0, arm: OUT, rate: SPIN }, (state, dt, t) => {
      state.arm = armAt(t);
      state.rate = finalSpin(mass, state.arm);
      state.turn += state.rate * dt;
      return t < 4.6;
    });
    return {
      time: spin.time,
      at: spin.at,
      sounds: [{ at: 1.2, play: 'whoosh', last: 1.2, loud: Math.min(1, 0.3 + ratio / 5) }],
      result: {
        headline: `Now ${ratio.toFixed(2)} times the starting spin`,
        met: met({ three: near(ratio, 3, 0.09), five: near(ratio, 5, 0.15), half: near(ratio, 0.5, 0.012) }),
      },
    };
  },
  rig(stage) {
    table(stage, -3, 3, { light: 2.7, height: 2.4, depth: 3 });
    const skater = new THREE.Group();
    skater.add(
      turned([[0, 0.24], [0.16, 0.24], [0.2, 0.4], [0.24, 1.1], [0.36, 1.2], [0.33, 1.4], [0.22, 1.7], [0.3, 2.05], [0.24, 2.22], [0.09, 2.28], [0.08, 2.4], [0, 2.4]], paint(COBALT)),
      prop(new THREE.SphereGeometry(0.26, 40, 28), paint('#f2cf9d', 0.4), 0, 2.62, 0),
      prop(new THREE.TorusGeometry(0.3, 0.05, 14, 56).rotateX(Math.PI / 2), paint(CHALK), 0, 1.2, 0),
      prop(new THREE.SphereGeometry(0.04, 16, 12), paint(INK), 0.09, 2.66, 0.235), prop(new THREE.SphereGeometry(0.04, 16, 12), paint(INK), -0.09, 2.66, 0.235),
      disc(0.62, 0.06, paint(CHALK), 0, 0.2), block(0.16, 0.07, 0.03, paint(TOMATO), 0, 0.2, 0.61), block(0.16, 0.07, 0.03, paint(TOMATO), 0, 0.2, -0.61),
    );
    const hands = [1, -1].map((side) => {
      const load = painted([
        [new THREE.CylinderGeometry(0.2, 0.2, 0.12, 40).translate(0, 0.15, 0), TOMATO], [new THREE.CylinderGeometry(0.2, 0.2, 0.12, 40).translate(0, -0.15, 0), TOMATO],
        [new THREE.CylinderGeometry(0.05, 0.05, 0.4, 24), INK],
      ]);
      const arm = new Link(0.055, paint('#f2cf9d', 0.4));
      skater.add(load, arm.mesh);
      return { side, load, arm };
    });
    stage.props.add(skater, disc(0.8, 0.14, paint(INK), 0, 0.07), disc(0.72, 0.05, metal(BRASS), 0, 0.155));
    const pull = (arm: number, rate: number, mass: number) => Math.min(1.3, mass * rate * rate * arm * 0.16);
    return {
      bounds: { left: -2.9, right: 2.9, bottom: -1, top: 3.3 },
      draw({ turn, arm }, { mass }) {
        skater.rotation.y = turn;
        for (const { side, load, arm: link } of hands) {
          const x = side * Math.max(arm * SCALE, 0.4);
          load.position.set(x, SHOULDER, 0);
          load.scale.setScalar(Math.cbrt(mass) * 0.85);
          link.set(v(side * 0.2, SHOULDER - 0.03), v(x, SHOULDER));
        }
      },
      readouts: ({ arm, rate }, { mass }) => [
        { label: 'Spin', value: `${rate.toFixed(1)} rad/s`, amount: rate / 24 },
        { label: 'Rotational inertia', value: `${inertia(mass, arm).toFixed(2)} kg·m²`, amount: inertia(mass, arm) / 12 },
      ],
      // The arms are in the picture plane only at the start, so that is when the arrows can be true to scale.
      forces: ({ turn, arm, rate }, { mass }) =>
        turn < 0.02 ? [arrow('tension', arm * SCALE, SHOULDER, -pull(arm, rate, mass), 0), arrow('tension', -arm * SCALE, SHOULDER, pull(arm, rate, mass), 0)] : [],
      drag: ({ x }) => ({ reach: Math.abs(x) / SCALE }),
      views: {
        weight: ({ arm, rate }, { mass }) => ({ focus: around(0.9, SHOULDER, 2.4), forces: [arrow('tension', arm * SCALE, SHOULDER, -pull(arm, rate, mass), 0, 'F'), arrow('gravity', arm * SCALE, SHOULDER, 0, -0.55), arrow('normal', arm * SCALE, SHOULDER, 0, 0.55, 'F_up')] }),
        whole: () => ({ focus: around(0, 1.6, 4, 1.4), forces: [] }),
      },
    };
  },
});
