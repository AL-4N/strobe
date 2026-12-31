import * as THREE from 'three';
import { clamp, G } from '../physics/constants.ts';
import { block, COBALT, Dial, disc, Link, table, Tag, TOMATO, tube, v, weight } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, post, prop, STEEL } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

const DROP = 1.6;
const TOP = 4.35;
const R = 0.62;
/** Height of the hooks when the weights are level. */
const LEVEL = 1.9;
const SHOW = { left: 2, right: 1.7 };

export const atwood = (left: number, right: number) => ({
  a: (G * (left - right)) / (left + right),
  tension: (2 * left * right * G) / (left + right),
});

export default defineLevel({
  id: 'uneven-pulley',
  title: 'Uneven pulley',
  brief: 'Two weights share one rope. Load them so the left one lands exactly on the beat.',
  verb: 'Let go',
  overlayLabel: 'Force arrows',
  controls: {
    left: { label: 'Left weight', symbol: 'm₁', unit: 'kg', min: 0.5, max: 4, step: 0.05, start: 2 },
    right: { label: 'Right weight', symbol: 'm₂', unit: 'kg', min: 0.5, max: 4, step: 0.05, start: 1.5 },
  },
  every: 0.25,
  goals: [
    { id: 'two', text: 'Land the left weight at 2 seconds' },
    { id: 'one', text: 'Land it at 1 second' },
    { id: 'heavy', text: 'Land it at 2 seconds with over 5 kg on the rope' },
  ],
  steps: {
    default: [
      {
        title: 'The falling weight',
        text: 'The rope pulls up on it, but with less than its weight. The leftover pull downward is what makes it speed up.',
        sheet: ['newton'],
        math: 'm_1 g - T = m_1 a',
        view: 'left',
        values: SHOW,
        at: 0.35,
        ask: {
          question: 'As the left weight falls, how does the rope’s pull on it compare with its weight?',
          choices: ['Bigger', 'The same', 'Smaller'],
          right: 2,
          because: 'If they were equal it wouldn’t speed up.',
        },
      },
      {
        title: 'The rising weight',
        text: 'The same rope pulls just as hard on this side. Here that is more than the weight, so this one speeds up upward, at exactly the same rate.',
        math: 'T - m_2 g = m_2 a',
        view: 'right',
        values: SHOW,
        at: 0.35,
      },
      {
        title: 'Treat them as one object',
        text: 'Add the two equations and the rope’s pull cancels. Only the difference in weight drives the motion, but all of the mass has to move.',
        sheet: ['newton'],
        math: 'a = {(m_1 - m_2) g}/{m_1 + m_2}',
        view: 'both',
        values: SHOW,
        at: 0.5,
        scrub: 'Move the clock',
      },
      {
        title: 'From acceleration to the beat',
        text: 'The left weight falls 1.6 m from rest. To take 2 s it needs *a* = 0.8 m/s². To take 1 s it needs four times as much.',
        sheet: ['position'],
        math: 'h = 1/2 at^2  "so"  a = {2h}/t^2',
        view: 'clock',
        values: SHOW,
        at: 1,
        scrub: 'Move the clock',
      },
      {
        title: 'Only the ratio matters',
        text: 'Double both weights and the difference doubles, but so does the total. The acceleration stays put. That’s how to land on the same beat with a heavier pair.',
        math: 'a = {m_1/m_2 - 1}/{m_1/m_2 + 1} g',
        view: 'both',
        values: { left: 4, right: 3.4 },
        at: 0.5,
      },
    ],
  },
  plan({ left, right }) {
    const { a } = atwood(left, right);
    const still = near(a, 0, 1e-6);
    const time = still ? 1 : Math.min(6, Math.sqrt((2 * DROP) / Math.abs(a)));
    const down = a > 0;
    return {
      time,
      at: (t) => ({ t, y: clamp(0.5 * a * t * t, -DROP, DROP) }),
      sounds: [{ at: 0, play: 'click' }, ...(still || time >= 6 ? [] : [{ at: time, play: 'thud' as const }])],
      result: {
        headline: still ? 'Balanced, so nothing moved' : down ? (time < 6 ? `Landed at ${time.toFixed(2)} s` : 'Still falling after 6 s') : 'The left weight went up',
        met: met({ two: down && near(time, 2, 0.04), one: down && near(time, 1, 0.03), heavy: down && near(time, 2, 0.04) && left + right > 5 }),
      },
    };
  },
  rig(stage) {
    table(stage, -2.6, 4.4, { light: 3.6, height: 2.9 });
    const wheel = new THREE.Group();
    wheel.position.set(0, TOP, 0);
    wheel.add(
      prop(new THREE.CylinderGeometry(R, R, 0.16, 64).rotateX(Math.PI / 2), paint(CHALK)),
      prop(new THREE.TorusGeometry(R, 0.05, 14, 64), metal(BRASS)),
      prop(new THREE.CylinderGeometry(0.1, 0.1, 0.3, 32).rotateX(Math.PI / 2), metal(BRASS)),
    );
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      wheel.add(prop(new THREE.CylinderGeometry(0.09, 0.09, 0.17, 24).rotateX(Math.PI / 2), paint(INK), Math.cos(a) * 0.36, Math.sin(a) * 0.36));
    }
    const [one, two] = [weight(TOMATO), weight(COBALT)];
    const ropes = [new Link(0.022, paint(INK, 0.8)), new Link(0.022, paint(INK, 0.8))];
    const over = tube(Array.from({ length: 13 }, (_, i) => v(-R * Math.cos((i / 12) * Math.PI) * 1.05, TOP + R * Math.sin((i / 12) * Math.PI) * 1.05)), 0.022, paint(INK, 0.8));
    const clock = new Dial(0.85, [[0, '0'], [0.25, '1'], [0.5, '2'], [0.75, '3']], { title: 'seconds' }).at(2.7, 3.1, -0.3);
    const tags = [new Tag(0.3), new Tag(0.3)];
    stage.props.add(
      wheel, over, one, two, clock.group,
      ...ropes.map((rope) => rope.mesh), ...tags.map((one_) => one_.mesh),
      post(0, -0.4, 0, TOP + 0.05, 0.07, metal(STEEL)), prop(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 24).rotateX(Math.PI / 2), metal(STEEL), 0, TOP, -0.22),
      post(2.7, -0.4, 0, 3.1, 0.05, metal(STEEL)), disc(0.45, 0.08, paint(INK), 0, 0.04, -0.4), disc(0.3, 0.08, paint(INK), 2.7, 0.04, -0.4),
      block(0.9, 0.12, 0.9, paint('#ffffff', 0.9), -R - 0.05, 0.06),
    );
    const size = (mass: number) => Math.cbrt(mass / 2) * 0.95;
    /** Rope end heights. The left weight's base starts one drop above its pad. */
    const hooks = (y: number, left: number, right: number) => [0.12 + DROP - y + 0.55 * size(left), LEVEL - 1.1 + y + 0.55 * size(right) - 0.55 + 0.1] as const;
    const pull = (y: number, { left, right }: typeof SHOW, unit: number) => {
      const { tension } = atwood(left, right);
      const [h1, h2] = hooks(y, left, right);
      const scale = unit / (G * 2);
      const center = (h: number, m: number) => h - 0.33 * size(m);
      return {
        left: [arrow('tension', -R * 1.05, center(h1, left), 0, tension * scale), arrow('gravity', -R * 1.05, center(h1, left), 0, -left * G * scale, 'm₁g')],
        right: [arrow('tension', R * 1.05, center(h2, right), 0, tension * scale), arrow('gravity', R * 1.05, center(h2, right), 0, -right * G * scale, 'm₂g')],
        h1,
        h2,
      };
    };
    return {
      trail: [one, two],
      bounds: { left: -2.4, right: 4.2, bottom: -0.7, top: 5.1 },
      draw({ t, y }, { left, right }) {
        const [h1, h2] = hooks(y, left, right);
        one.position.set(-R * 1.05, h1, 0);
        two.position.set(R * 1.05, h2, 0);
        one.scale.setScalar(size(left));
        two.scale.setScalar(size(right));
        ropes[0]!.set(v(-R * 1.05, TOP), v(-R * 1.05, h1));
        ropes[1]!.set(v(R * 1.05, TOP), v(R * 1.05, h2));
        wheel.rotation.z = y / R;
        clock.set(t / 4);
        tags[0]!.text = `${left.toFixed(2)} kg`;
        tags[0]!.at(-R - 0.95, h1 - 0.35 * size(left), 0.1);
        tags[1]!.text = `${right.toFixed(2)} kg`;
        tags[1]!.at(R + 0.95, h2 - 0.35 * size(right), 0.1);
      },
      readouts(_, { left, right }) {
        const { a, tension } = atwood(left, right);
        return [
          { label: 'Acceleration', value: `${a.toFixed(2).replace('-', '−')} m/s²`, amount: a / G, signed: true },
          { label: 'Rope tension', value: `${tension.toFixed(1)} N`, amount: tension / 40 },
        ];
      },
      forces: ({ y }, values) => {
        const { left, right } = pull(y, values, 0.8);
        return [...left, ...right];
      },
      views: {
        left: ({ y }, values) => {
          const { left, h1 } = pull(y, values, 1);
          return { focus: around(-R, h1 - 0.35, 2.9), forces: left };
        },
        right: ({ y }, values) => {
          const { right, h2 } = pull(y, values, 1);
          return { focus: around(R, h2 - 0.35, 2.9), forces: right };
        },
        both: ({ y }, values) => {
          const { left, right } = pull(y, values, 0.6);
          return { focus: around(0, 2.4, 5.4, 1), forces: [...left, ...right] };
        },
        clock: () => ({ focus: around(1.2, 2.4, 5.2, 1.2), forces: [] }),
      },
    };
  },
});
