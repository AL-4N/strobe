import * as THREE from 'three';
import { G, rad } from '../physics/constants.ts';
import { block, disc, Link, painted, table, Tag, TOMATO, v } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, post, prop, STEEL, wood } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

const SWING = rad(14);
const PIVOT = { x: 1.2, y: 4.1 };
const SCALE = 1.6;
const BEATS = [1, 2];
const SHOW = { length: 0.99, mass: 1, beat: 1 };

/** Period of a pendulum, with the first correction for swinging wide. */
export const period = (length: number) => 2 * Math.PI * Math.sqrt(length / G) * (1 + SWING ** 2 / 16);

export default defineLevel({
  id: 'keep-the-beat',
  title: 'Keep the beat',
  brief: 'The metronome swings there and back once per beat. Cut the string so your pendulum keeps time with it.',
  verb: 'Swing',
  overlayLabel: 'Force arrows',
  controls: {
    length: { label: 'String length', symbol: 'L', unit: 'm', min: 0.1, max: 2, step: 0.01, start: 0.6 },
    mass: { label: 'Bob mass', symbol: 'm', unit: 'kg', min: 0.5, max: 3, step: 0.5, start: 1 },
    beat: { label: 'One full swing', symbol: '', unit: '', min: 0, max: 1, step: 1, start: 1, names: ['1 s', '2 s'] },
  },
  goals: [
    { id: 'two', text: 'Keep the 2 second beat' },
    { id: 'heavy', text: 'Keep it with the heaviest bob' },
    { id: 'one', text: 'Keep the 1 second beat' },
  ],
  steps: {
    default: [
      {
        title: 'Two forces on the bob',
        text: 'Gravity pulls down and the string pulls along itself. Away from the middle they don’t line up, and what’s left over points back toward the lowest point.',
        sheet: ['newton'],
        view: 'bob',
        values: SHOW,
        at: 0,
        ask: {
          question: 'Make the bob three times heavier. What happens to the time for one swing?',
          choices: ['Longer', 'Shorter', 'No change'],
          right: 2,
          because: 'A heavier bob is pulled harder and is harder to move, in the same proportion.',
        },
      },
      {
        title: 'The pull back follows the swing',
        text: 'Slide the bob along. The farther out it is, the harder it’s pulled back. That’s what makes it swing instead of just hang.',
        math: 'F = -mg sin θ',
        view: 'bob',
        values: SHOW,
        at: 0.05,
        scrub: 'Move the bob',
      },
      {
        title: 'Only length and gravity are left',
        text: 'For small swings, the time there and back depends on the string and on *g*. The mass has cancelled, and so has how far you pulled it.',
        sheet: ['pendulum'],
        math: 'L = {gT^2}/{4π^2}',
        view: 'whole',
        values: SHOW,
        at: 0.1,
        scrub: 'Move the clock',
      },
      {
        title: 'Half the time, a quarter of the string',
        text: 'The length is under a square root. To halve the time you need a string four times shorter: 0.25 m in place of 0.99 m.',
        math: '2π sqrt{{L/4}/g} = 1/2 T',
        view: 'whole',
        values: { length: 0.25, mass: 1, beat: 0 },
        at: 0.1,
        scrub: 'Move the clock',
      },
    ],
  },
  plan({ length, mass, beat }) {
    const [mine, wanted] = [period(length), BEATS[beat]!];
    const kept = near(mine / wanted, 1, 0.012);
    const time = 3 * wanted + 0.4;
    // Close enough counts as exact, so a good match also looks like one.
    const shown = kept ? wanted : mine;
    return {
      time,
      at: (t) => ({ angle: SWING * Math.cos((2 * Math.PI * t) / shown), beat: Math.cos((2 * Math.PI * t) / wanted), rate: -Math.sin((2 * Math.PI * t) / shown) }),
      sounds: [...[0, 1, 2, 3].map((n) => ({ at: n * wanted, play: 'tick' as const })), ...Array.from({ length: 1 + Math.floor(time / shown) }, (_, n) => ({ at: n * shown, play: 'ping' as const, pitch: 740, loud: 0.5 }))],
      result: {
        headline: kept ? 'Right on the beat' : `Each swing takes ${mine.toFixed(2)} s, ${mine > wanted ? 'too slow' : 'too fast'}`,
        met: met({ two: kept && beat === 1, heavy: kept && beat === 1 && mass >= 3, one: kept && beat === 0 }),
      },
    };
  },
  rig(stage) {
    table(stage, -3.6, 4, { light: 3.5, height: 2.6 });
    const bob = painted([
      [new THREE.SphereGeometry(0.2, 40, 28), TOMATO], [new THREE.TorusGeometry(0.2, 0.018, 12, 48).rotateX(Math.PI / 2), CHALK],
      [new THREE.CylinderGeometry(0.035, 0.05, 0.08, 20).translate(0, 0.21, 0), INK],
    ]);
    const string = new Link(0.012, paint(INK, 0.8));
    const steel = metal(STEEL);
    const tag = new Tag(0.3);

    // Metronome: a timber obelisk with an upside-down pendulum.
    const body = new THREE.Shape().moveTo(-0.72, 0).lineTo(0.72, 0).lineTo(0.34, 2).lineTo(-0.34, 2).lineTo(-0.72, 0);
    const face = new THREE.Shape().moveTo(-0.52, 0.42).lineTo(0.52, 0.42).lineTo(0.26, 1.85).lineTo(-0.26, 1.85).lineTo(-0.52, 0.42);
    const arm = new THREE.Group();
    arm.position.set(-2.1, 0.5, 0.42);
    arm.add(post(0, 0, 0, 1.75, 0.022, metal(BRASS)), block(0.24, 0.2, 0.06, paint(TOMATO), 0, 1.2, 0));
    stage.props.add(
      prop(new THREE.ExtrudeGeometry(body, { depth: 0.7, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 }), wood('#8a5a34', '#4d2d16'), -2.1, 0.03, -0.4),
      prop(new THREE.ExtrudeGeometry(face, { depth: 0.02, bevelEnabled: false }), paint('#fffaf0', 0.7), -2.1, 0.03, 0.335),
      arm, bob, string.mesh, tag.mesh,
      post(PIVOT.x + 1.4, -0.4, 0, PIVOT.y + 0.12, 0.06, steel), prop(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 20).rotateZ(Math.PI / 2), steel, PIVOT.x + 0.6, PIVOT.y + 0.07, -0.4),
      prop(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 20).rotateX(Math.PI / 2), metal(BRASS), PIVOT.x, PIVOT.y + 0.02, -0.18), disc(0.5, 0.09, paint(INK), PIVOT.x + 1.4, 0.045, -0.4),
    );
    const place = (angle: number, length: number) => ({ x: PIVOT.x + Math.sin(angle) * length * SCALE, y: PIVOT.y - Math.cos(angle) * length * SCALE });
    const pushes = (angle: number, rate: number, length: number, unit: number, split = false) => {
      const { x, y } = place(angle, length);
      const pull = (Math.cos(angle) + 2 * (1 - Math.cos(SWING)) * rate * rate) * unit;
      const back = Math.sin(angle) * unit * 1.6;
      return [
        arrow('gravity', x, y, 0, -unit),
        arrow('tension', x, y, -Math.sin(angle) * pull, Math.cos(angle) * pull),
        ...(split ? [arrow('net', x, y, -Math.cos(angle) * back, -Math.sin(angle) * back, 'mg sin θ')] : []),
      ];
    };
    return {
      trail: [bob],
      bounds: { left: -3.4, right: 3.8, bottom: -0.7, top: 4.4 },
      draw({ angle, beat }, { length, mass }) {
        const { x, y } = place(angle, length);
        bob.position.set(x, y, 0);
        bob.rotation.z = angle;
        bob.scale.setScalar(Math.cbrt(mass) * 0.92);
        string.set(v(PIVOT.x, PIVOT.y), v(x, y + 0.1));
        arm.rotation.z = -beat * 0.3;
        tag.at(PIVOT.x + 0.75, PIVOT.y - 0.3, 0.1).text = `${length.toFixed(2)} m`;
      },
      readouts: (_, { length, beat }) => [
        { label: 'Your swing', value: `${period(length).toFixed(2)} s`, amount: period(length) / 3 },
        { label: 'The beat', value: `${BEATS[beat]!.toFixed(2)} s`, amount: BEATS[beat]! / 3 },
      ],
      forces: ({ angle, rate }, { length }) => pushes(angle, rate, length, 0.7),
      drag: ({ y }) => ({ length: (PIVOT.y - y) / SCALE }),
      views: {
        bob: ({ angle, rate }, { length }) => {
          const { x, y } = place(angle, length);
          return { focus: around(x * 0.4 + PIVOT.x * 0.6, y, 2.4), forces: pushes(angle, rate, length, 0.75, true) };
        },
        whole: () => ({ focus: { left: -3.2, right: 3.4, bottom: -0.3, top: 4.4, center: true }, forces: [] }),
      },
    };
  },
});
