import * as THREE from 'three';
import { G } from '../physics/constants.ts';
import { Beads, block, clear, disc, glass, table, TOMATO } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, post, turned } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

const WIDE = 4;
/** Level in the first standing tube, in centimetres above the pipe. */
const HIGH = 48;
/** Scene metres per centimetre: across the pipe, and up the standing tubes. */
const ACROSS = 0.25;
const UP = 0.055;
const AXIS = 1.05;
const [FROM, TO] = [-4.2, 4.2];
const TUBES = { wide: -2.6, narrow: 0.4 };
const SHOW = { speed: 0.6, narrow: 2 };

export const narrowSpeed = (speed: number, narrow: number) => speed * (WIDE / narrow) ** 2;
/** How much lower the water stands over the narrow part, in centimetres. */
export const levelDrop = (speed: number, narrow: number) => ((narrowSpeed(speed, narrow) ** 2 - speed ** 2) / (2 * G)) * 100;

/** Pipe diameter at a point along it, in centimetres. */
const width = (x: number, narrow: number) => {
  const s = THREE.MathUtils.smoothstep(Math.abs(x - TUBES.narrow), 0.7, 1.7);
  return narrow + (WIDE - narrow) * s;
};

export default defineLevel({
  id: 'pinch-the-hose',
  title: 'Pinch the hose',
  brief: 'Water runs through a pipe with a narrow middle. The standing tubes show the pressure in each part.',
  verb: 'Turn it on',
  overlayLabel: 'Motion arrows',
  controls: {
    speed: { label: 'Water speed', symbol: 'v₁', unit: 'm/s', min: 0.2, max: 1.5, step: 0.05, start: 0.6 },
    narrow: { label: 'Narrow width', symbol: 'd₂', unit: 'cm', min: 1, max: 4, step: 0.05, start: 3 },
  },
  goals: [
    { id: 'thirty', text: 'Make the second tube stand 30 cm lower' },
    { id: 'slow', text: 'Do it with 0.4 m/s or less in the wide part' },
    { id: 'half', text: 'Make it 15 cm lower with the middle 1.5 to 2 cm wide' },
  ],
  steps: {
    default: [
      {
        title: 'Same water, less room',
        text: 'Water can’t pile up or squash, so as much flows through the narrow part each second as through the wide part. Less room means it has to go faster.',
        sheet: ['continuity'],
        math: 'v_2 = A_1/A_2 v_1',
        view: 'pipe',
        values: SHOW,
        at: 1,
        ask: {
          question: 'Where is the pressure in the water lowest?',
          choices: ['In the wide part', 'In the narrow part', 'The same all along'],
          right: 1,
          because: 'It sounds backward, but the next step shows why it has to be.',
        },
      },
      {
        title: 'Something has to speed it up',
        text: 'Look at the bit of water entering the narrow part. It’s speeding up, so the push from behind must beat the push from ahead. The pressure ahead is lower.',
        sheet: ['pressure'],
        math: 'P_1 > P_2  "so"  v_2 > v_1',
        view: 'neck',
        values: SHOW,
        at: 1,
      },
      {
        title: 'Reading the tubes',
        text: 'Each standing tube fills until its weight balances the pressure below it. The difference in height is the difference in pressure.',
        sheet: ['gauge'],
        math: 'P_1 - P_2 = ρgh',
        view: 'tubes',
        values: SHOW,
        at: 1,
        scrub: 'Open the tap',
      },
      {
        title: 'Pressure pays for speed',
        text: 'This is energy conservation for a flowing liquid. What the water gains in motion, it loses in pressure.',
        sheet: ['bernoulli'],
        math: ['P_1 - P_2 = 1/2 ρv_2^2 - 1/2 ρv_1^2', 'gh = 1/2 v_2^2 - 1/2 v_1^2'],
        view: 'tubes',
        values: SHOW,
        at: 1,
      },
      {
        title: 'Why width matters so much',
        text: 'Halve the width and the area drops to a quarter, so the speed goes up four times and *v²* goes up sixteen times. A small squeeze goes a long way.',
        math: ['A = 1/4 πd^2', 'v_2 = par{d_1/d_2}^2 v_1'],
        view: 'pipe',
        values: { speed: 0.4, narrow: 1.6 },
        at: 1,
      },
    ],
  },
  plan({ speed, narrow }) {
    const drop = levelDrop(speed, narrow);
    const empty = drop > HIGH;
    const thirty = near(drop, 30, 1.5);
    // Beads keep equal volumes between them, so they spread out where the pipe is narrow.
    return {
      time: 4,
      at: (t) => {
        const open = 1 - Math.exp(-1.6 * t);
        return { open: open / (1 - Math.exp(-6.4)), gone: speed * (t - open / 1.6) };
      },
      sounds: [{ at: 0, play: 'pour', last: 4, loud: 0.5 + speed / 3 }],
      result: {
        headline: empty ? 'So fast that the second tube ran dry' : `The second tube stands ${drop.toFixed(1)} cm lower`,
        met: met({ thirty, slow: thirty && speed <= 0.4 + 1e-6, half: near(drop, 15, 0.8) && narrow >= 1.5 && narrow <= 2 + 1e-6 }),
      },
    };
  },
  rig(stage) {
    table(stage, -4.8, 4.8, { light: 3.9, height: 3.4 });
    const steps = 96;
    const xs = Array.from({ length: steps + 1 }, (_, i) => FROM + ((TO - FROM) * i) / steps);
    const shell = (material: THREE.Material) => {
      const mesh = clear(turned(xs.map((x): [number, number] => [1, x]), material));
      mesh.rotation.z = -Math.PI / 2;
      mesh.position.y = AXIS;
      mesh.frustumCulled = false;
      return mesh;
    };
    const [pipe, water] = [shell(glass('#dff1ff', 0.28)), shell(glass('#2f86c9', 0.4))];
    /** Lathe points come in rings: one ring per turn step, each running along the pipe. */
    const shape = (mesh: THREE.Mesh, narrow: number, trim: number) => {
      const position = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
      const turns = position.count / (steps + 1);
      for (let i = 0; i < turns; i++) {
        const a = (i / (turns - 1)) * Math.PI * 2;
        for (let j = 0; j <= steps; j++) {
          const r = (width(xs[j]!, narrow) / 2) * ACROSS - trim;
          position.setXYZ(i * (steps + 1) + j, Math.sin(a) * r, xs[j]!, Math.cos(a) * r);
        }
      }
      position.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
    };
    const tubes = Object.values(TUBES).map((x, i) => {
      const height = HIGH * UP + 0.35;
      const wall = clear(disc(0.13, 1, glass('#dff1ff', 0.3), x));
      const column = clear(disc(0.105, 1, glass('#2f86c9', 0.75), x));
      const cap = clear(disc(0.13, 0.03, paint(TOMATO), x));
      return { x, i, height, wall, column, cap };
    });
    const count = 46;
    const beads = new Beads(count, 0.045, paint(CHALK));
    const top = AXIS + (WIDE / 2) * ACROSS;
    const guide = block(TUBES.narrow - TUBES.wide + 0.5, 0.02, 0.02, paint(INK), (TUBES.wide + TUBES.narrow) / 2, top + HIGH * UP, 0.16);
    stage.props.add(
      beads.mesh, water, pipe, ...tubes.flatMap(({ wall, column, cap }) => [column, wall, cap]), guide,
      ...[-3.7, 3.5].flatMap((x) => [post(x, 0, 0, AXIS - 0.5, 0.06, paint(INK)), disc(0.3, 0.07, paint(INK), x, 0.035)]),
      ...[FROM, TO].map((x) => { const ring = disc(0.58, 0.16, metal(BRASS), x, AXIS); ring.rotation.z = Math.PI / 2; return ring; }),
    );
    let shaped = -1;
    /** Position of a bead that has this share of the pipe's volume behind it. */
    let volume: number[] = [];
    const find = (share: number) => {
      const goal = share * volume.at(-1)!;
      let j = volume.findIndex((one) => one >= goal);
      j = Math.max(1, j);
      const part = (goal - volume[j - 1]!) / (volume[j]! - volume[j - 1]!);
      return xs[j - 1]! + part * (xs[j]! - xs[j - 1]!);
    };
    const speeds = (open: number, { speed, narrow }: typeof SHOW) => [
      arrow('velocity', -3.6, AXIS, speed * open * 0.42, 0, 'v₁'),
      arrow('velocity', TUBES.narrow - 0.3, AXIS, Math.min(2.6, narrowSpeed(speed, narrow) * open * 0.42), 0, 'v₂'),
    ];
    return {
      bounds: { left: -4.6, right: 4.6, bottom: -0.7, top: 4.7 },
      draw({ open, gone }, { speed, narrow }) {
        if (narrow !== shaped) {
          shaped = narrow;
          shape(pipe, narrow, 0);
          shape(water, narrow, 0.025);
          let sum = 0;
          volume = xs.map((x) => (sum += width(x, narrow) ** 2));
        }
        const drop = Math.min(HIGH, levelDrop(speed, narrow) * open * open);
        for (const { x, i, height, wall, column, cap } of tubes) {
          const base = AXIS + (width(x, narrow) / 2) * ACROSS - 0.03;
          const level = top + (HIGH - (i ? drop : 0)) * UP;
          const end = top + height;
          wall.scale.y = end - base;
          wall.position.y = (end + base) / 2;
          column.scale.y = Math.max(0.01, level - base);
          column.position.y = (level + base) / 2;
          cap.position.y = level;
        }
        const wideVolume = (WIDE ** 2 * (TO - FROM)) / (volume.at(-1)! * ((TO - FROM) / steps));
        for (let i = 0; i < count; i++) {
          const share = (((i + 0.5) / count + ((gone * 0.75) / (TO - FROM)) * wideVolume) % 1 + 1) % 1;
          const x = find(share);
          const r = (width(x, narrow) / 2) * ACROSS * 0.72 * Math.sqrt(((i * 7) % count) / count);
          const a = i * 2.4;
          beads.put(i, x, AXIS + Math.sin(a) * r, Math.cos(a) * r, 0.9);
        }
      },
      readouts: ({ open }, { speed, narrow }) => [
        { label: 'Narrow speed', value: `${narrowSpeed(speed, narrow).toFixed(1)} m/s`, amount: narrowSpeed(speed, narrow) / 8 },
        { label: 'Tube drop', value: `${Math.min(HIGH, levelDrop(speed, narrow) * open * open).toFixed(1)} cm`, amount: (levelDrop(speed, narrow) * open * open) / HIGH },
      ],
      forces: ({ open }, values) => speeds(open, values),
      views: {
        pipe: ({ open }, values) => ({ focus: around(-1.2, AXIS + 0.3, 2.9, 2), forces: speeds(open, values) }),
        neck: ({ open }, { speed, narrow }) => {
          const ease = Math.min(0.75, (levelDrop(speed, narrow) / HIGH) * 1.6) * open;
          return { focus: around(-0.8, AXIS + 0.15, 1.9), forces: [arrow('pressure', -1.95, AXIS, 0.95, 0, 'P₁A'), arrow('pressure', 0.5, AXIS, -0.95 * (1 - ease), 0, 'P₂A')] };
        },
        tubes: ({ open }, { speed, narrow }) => {
          const drop = Math.min(HIGH, levelDrop(speed, narrow) * open * open) * UP;
          return { focus: around(-1.1, 2.7, 3.6), forces: drop > 0.02 ? [arrow('length', TUBES.narrow + 0.35, top + HIGH * UP, 0, -drop, 'h')] : [] };
        },
      },
    };
  },
});
