import * as THREE from 'three';
import { clamp, G } from '../physics/constants.ts';
import { block, COBALT, disc, Link, table, Tag, TOMATO, v, weight } from '../stage/parts.ts';
import { BRASS, INK, metal, paint, post, prop, STEEL, wood } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

const LEFT = { mass: 3, distance: 0.8 };
/** Scene metres per metre of beam, so the beam is big enough to see. */
const SCALE = 2;
const PIVOT = 3.7;
const CORD = 0.45;
const SHOW = { mass: 4, distance: 0.6 };

export default defineLevel({
  id: 'balancing-act',
  title: 'Balancing act',
  brief: 'The red weight is 3 kg, hung 0.8 m from the middle. Hang the blue one so the beam stays level.',
  verb: 'Let go',
  overlayLabel: 'Force arrows',
  controls: {
    mass: { label: 'Blue weight', symbol: 'm', unit: 'kg', min: 0.5, max: 6, step: 0.5, start: 2 },
    distance: { label: 'From the middle', symbol: 'r', unit: 'm', min: 0.1, max: 1.3, step: 0.05, start: 0.5 },
  },
  goals: [
    { id: 'level', text: 'Keep the beam level' },
    { id: 'light', text: 'Balance it with 2 kg or less' },
    { id: 'close', text: 'Balance it from half a meter or closer' },
  ],
  steps: {
    default: [
      {
        title: 'A weight and its lever arm',
        text: 'Each weight tries to turn the beam. Its turning effect, the torque, is its pull times how far out it hangs.',
        sheet: ['torque'],
        math: 'τ_1 = r_1 m_1 g',
        view: 'red',
        values: SHOW,
        ask: {
          question: 'Can a light weight balance a heavy one?',
          choices: ['Yes, if it hangs farther out', 'Yes, if it hangs closer in', 'Never'],
          right: 0,
          because: 'Distance multiplies the pull, so less weight farther out can turn the beam just as hard.',
        },
      },
      {
        title: 'The other side turns the other way',
        text: 'The blue weight pulls down harder, but from closer in. It turns the beam clockwise, exactly as hard as red turns it the other way.',
        sheet: ['angularNewton'],
        math: '∑ τ = r_1 m_1 g - r_2 m_2 g = 0',
        view: 'blue',
        values: SHOW,
      },
      {
        title: 'Balanced means the torques cancel',
        text: '3 kg at 0.8 m and 4 kg at 0.6 m both make 2.4 when you multiply. Gravity is on both sides, so *g* cancels.',
        math: ['m_1 r_1 = m_2 r_2', '3(0.8) = 4(0.6) = 2.4'],
        view: 'beam',
        values: SHOW,
      },
      {
        title: 'What the hook feels',
        text: 'The pull at the middle holds up everything, so it matches the total weight. It makes no torque, because its lever arm is zero.',
        sheet: ['newton'],
        math: ['∑ F = F - m_"total" g = 0', 'τ = (0) F = 0'],
        view: 'hook',
        values: SHOW,
      },
      {
        title: 'When they don’t cancel',
        text: 'Move the blue weight in and its torque shrinks. The leftover torque tips the beam toward red.',
        sheet: ['angularNewton'],
        math: 'α = {r_1 m_1 g - r_2 m_2 g}/I',
        view: 'beam',
        values: { mass: 4, distance: 0.3 },
        at: 1,
        scrub: 'Let it tip',
      },
    ],
  },
  plan({ mass, distance }) {
    const lean = LEFT.mass * LEFT.distance - mass * distance;
    const level = near(lean, 0, 0.01);
    const settle = level ? 0 : clamp(lean * 0.16, -0.34, 0.34) + Math.sign(lean) * 0.03;
    return {
      time: 2.6,
      at: (t) => ({ tilt: settle * (1 - Math.exp(-1.7 * t) * Math.cos(4.6 * t)) }),
      sounds: [{ at: 0, play: 'click' }, ...(level ? [] : [{ at: 0.65, play: 'thud' as const, loud: 0.5 }])],
      result: {
        headline: level ? 'Level' : `Tipped to ${lean > 0 ? 'red' : 'blue'} by ${(Math.abs(lean) * G).toFixed(1)} N·m`,
        met: met({ level, light: level && mass <= 2, close: level && distance <= 0.5 + 1e-6 }),
      },
    };
  },
  rig(stage) {
    table(stage, -3.6, 3.6, { light: 3.2, height: 1.9 });
    const beam = new THREE.Group();
    beam.position.y = PIVOT;
    beam.add(block(2.8 * SCALE, 0.13, 0.22, wood()));
    for (let i = -13; i <= 13; i++) if (i) beam.add(block(0.02, i % 5 ? 0.07 : 0.13, 0.01, paint(INK), (i / 10) * SCALE, 0, 0.116));
    const [red, blue] = [weight(TOMATO), weight(COBALT)];
    const cords = [new Link(0.016, paint(INK, 0.8)), new Link(0.016, paint(INK, 0.8))];
    const tags = [new Tag(0.3), new Tag(0.3)];
    const steel = metal(STEEL);
    stage.props.add(
      beam, red, blue, ...cords.map((cord) => cord.mesh), ...tags.map((tag) => tag.mesh),
      post(0, -0.55, 0, PIVOT + 0.75, 0.06, steel), prop(new THREE.CylinderGeometry(0.045, 0.045, 0.66, 20).rotateX(Math.PI / 2), steel, 0, PIVOT + 0.7, -0.25),
      post(0, 0, PIVOT, PIVOT + 0.7, 0.02, metal(BRASS)), prop(new THREE.SphereGeometry(0.1, 32, 20), metal(BRASS), 0, PIVOT, 0), disc(0.7, 0.1, paint(INK), 0, 0.05, -0.55),
    );
    const size = (mass: number) => Math.cbrt(mass / 2.2);
    const hung = (tilt: number, side: number, distance: number) => ({ x: side * distance * SCALE * Math.cos(tilt), y: PIVOT + side * distance * SCALE * Math.sin(tilt) });
    const pull = (tilt: number, side: number, mass: number, distance: number, label: string) => {
      const { x, y } = hung(tilt, side, distance);
      return arrow('gravity', x, y, 0, -mass * 0.2, label);
    };
    const pulls = (tilt: number, { mass, distance }: typeof SHOW) => [pull(tilt, -1, LEFT.mass, LEFT.distance, 'm₁g'), pull(tilt, 1, mass, distance, 'm₂g')];
    const arms = (tilt: number, { distance }: typeof SHOW) => {
      const [a, b] = [hung(tilt, -1, LEFT.distance), hung(tilt, 1, distance)];
      return [arrow('length', 0, PIVOT + 0.3, a.x, a.y - PIVOT, 'r₁'), arrow('length', 0, PIVOT + 0.3, b.x, b.y - PIVOT, 'r₂')];
    };
    return {
      bounds: { left: -3.4, right: 3.4, bottom: -0.7, top: 4.9 },
      draw({ tilt }, { mass, distance }) {
        beam.rotation.z = tilt;
        [[red, LEFT.mass, -1, LEFT.distance], [blue, mass, 1, distance]].forEach((row, i) => {
          const [one, m, side, far] = row as [typeof red, number, number, number];
          const { x, y } = hung(tilt, side, far);
          one.position.set(x, y - CORD, 0);
          one.scale.setScalar(size(m));
          cords[i]!.set(v(x, y), v(x, y - CORD - 0.03));
          tags[i]!.at(x, y - CORD - 0.62 * size(m) - 0.22, 0.1).text = `${m} kg`;
        });
      },
      readouts: (_, { mass, distance }) => [
        { label: 'Red’s torque', value: `${(LEFT.mass * LEFT.distance * G).toFixed(1)} N·m`, amount: (LEFT.mass * LEFT.distance) / 7.8 },
        { label: 'Blue’s torque', value: `${(mass * distance * G).toFixed(1)} N·m`, amount: (mass * distance) / 7.8 },
      ],
      forces: ({ tilt }, values) => pulls(tilt, values),
      drag: ({ x }) => ({ distance: x / SCALE }),
      views: {
        red: ({ tilt }, values) => ({ focus: around(-0.9, PIVOT - 0.5, 3), forces: [pulls(tilt, values)[0]!, arms(tilt, values)[0]!] }),
        blue: ({ tilt }, values) => ({ focus: around(0.8, PIVOT - 0.5, 3), forces: [pulls(tilt, values)[1]!, arms(tilt, values)[1]!] }),
        beam: ({ tilt }, values) => ({ focus: around(0, 2.9, 4.4, 1.5), forces: [...pulls(tilt, values), ...arms(tilt, values)] }),
        hook: ({ tilt }, values) => ({ focus: around(0, PIVOT - 0.2, 3.6), forces: [...pulls(tilt, values), arrow('tension', 0, PIVOT, 0, (LEFT.mass + values.mass) * 0.2)] }),
      },
    };
  },
});
