import * as THREE from 'three';
import { along, Beads, block, clear, COPPER, flat, Link, table, tag, Tag, v } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, prop, turned } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

const OTHERS = 10;
const SHOW = { wiring: 2, resistance: 10, voltage: 9 };

/** Current through each lamp, in amps. Lamp A's resistance varies, B and C are fixed. */
export function currents(wiring: number, resistance: number, voltage: number): [number, number, number] {
  if (wiring === 0) {
    const all = voltage / (resistance + 2 * OTHERS);
    return [all, all, all];
  }
  if (wiring === 1) return [voltage / resistance, voltage / OTHERS, voltage / OTHERS];
  const all = voltage / (resistance + OTHERS / 2);
  return [all, all / 2, all / 2];
}
export const powers = (wiring: number, resistance: number, voltage: number) => {
  const [a, b, c] = currents(wiring, resistance, voltage);
  return [a * a * resistance, b * b * OTHERS, c * c * OTHERS] as const;
};

const [LEFT, RIGHT, LOW, HIGH] = [-3.1, 3.1, 0.75, 3.55];
const BATTERY = 0.75;
/** Lamp positions and the loops charge runs around, for each way of wiring. */
const LAYOUTS = [
  { lamps: [[-1.9, HIGH], [0, HIGH], [1.9, HIGH]], loops: [[0, 1, 2]], paths: [[[LEFT, LOW], [LEFT, HIGH], [RIGHT, HIGH], [RIGHT, LOW], [LEFT, LOW]]] },
  {
    lamps: [[0, 3.75], [0, 2.75], [0, 1.75]],
    loops: [[0], [1], [2]],
    paths: [3.75, 2.75, 1.75].map((y) => [[LEFT, LOW], [LEFT, y], [RIGHT, y], [RIGHT, LOW], [LEFT, LOW]]),
  },
  {
    lamps: [[-1.5, 2.75], [1.4, 3.45], [1.4, 2.05]],
    loops: [[1], [2]],
    paths: [3.45, 2.05].map((y) => [[LEFT, LOW], [LEFT, 2.75], [0.2, 2.75], [0.2, y], [2.6, y], [2.6, 2.75], [RIGHT, 2.75], [RIGHT, LOW], [LEFT, LOW]]),
  },
] as { lamps: [number, number][]; loops: number[][]; paths: [number, number][][] }[];

export default defineLevel({
  id: 'three-equal-lamps',
  title: 'Three equal lamps',
  brief: 'Lamps B and C are 10 Ω each. Choose the wiring and lamp A’s resistance so all three glow the same.',
  verb: 'Switch on',
  overlayLabel: 'Current arrows',
  controls: {
    wiring: { label: 'Wiring', symbol: '', unit: '', min: 0, max: 2, step: 1, start: 2, names: ['Line', 'Side by side', '1 + 2'] },
    resistance: { label: 'Lamp A', symbol: 'R', unit: 'Ω', min: 1, max: 20, step: 0.5, start: 6 },
    voltage: { label: 'Battery', symbol: 'V', unit: 'V', min: 3, max: 12, step: 1, start: 9 },
  },
  goals: [
    { id: 'equal', text: 'Make all three lamps glow the same' },
    { id: 'bright', text: 'Do it at 9 V or less, with every lamp above 6 W' },
    { id: 'pair', text: 'Make them match with A feeding B and C as a pair' },
  ],
  steps: {
    default: [
      {
        title: 'Charge never gets used up',
        text: 'Follow the current. All of it goes through lamp A, then it splits. What reaches the split is what leaves it, so B and C get half each.',
        sheet: ['current'],
        math: 'I_A = I_B + I_C',
        view: 'split',
        values: SHOW,
        at: 1,
        ask: {
          question: 'All three lamps are 10 Ω, wired as one and a pair. Which is brightest?',
          choices: ['Lamp A', 'B and C', 'All the same'],
          right: 0,
          because: 'A carries the whole current. B and C each carry half of it.',
        },
      },
      {
        title: 'Half the current, a quarter of the light',
        text: 'Brightness follows power, and power goes with the current squared. With equal lamps, A gives four times the light of B.',
        sheet: ['electricPower', 'ohm'],
        math: 'P = I(IR) = I^2 R',
        view: 'board',
        values: SHOW,
        at: 1,
      },
      {
        title: 'Give A less resistance',
        text: 'A carries twice the current of B. To match its power, A’s resistance must be four times smaller: 2.5 Ω.',
        math: '(2I)^2 R_A = I^2 (10 Ω)',
        view: 'lampA',
        values: { wiring: 2, resistance: 2.5, voltage: 9 },
        at: 1,
      },
      {
        title: 'In a line: shared voltage',
        text: 'One path means one current through all three, so equal lamps match. But they split the battery’s voltage three ways, so they’re dim.',
        sheet: ['series'],
        math: 'I = V/{R + R + R} = V/{3R}',
        view: 'board',
        values: { wiring: 0, resistance: 10, voltage: 9 },
        at: 1,
      },
      {
        title: 'Side by side: full voltage each',
        text: 'Every lamp connects straight to the battery, so each one is as bright as if it were alone. The battery supplies three times the current to do it.',
        sheet: ['parallel'],
        math: ['P = V^2/R', 'R_"all" = R/3'],
        view: 'board',
        values: { wiring: 1, resistance: 10, voltage: 9 },
        at: 1,
      },
    ],
  },
  plan({ wiring, resistance, voltage }) {
    const [a, b] = powers(wiring, resistance, voltage);
    const equal = near(a / b, 1, 0.02);
    return {
      time: 2.4,
      at: (t) => ({ on: 1 - Math.exp(-3.2 * t), gone: Math.max(0, t - 0.15) }),
      sounds: [{ at: 0, play: 'click' }],
      result: {
        headline: equal ? `All equal, ${b.toFixed(1)} W each` : a > b ? `A gives ${(a / b).toFixed(1)} times the light of B and C` : `B and C each give ${(b / a).toFixed(1)} times the light of A`,
        met: met({ equal, bright: equal && voltage <= 9 && b > 6, pair: equal && wiring === 2 }),
      },
    };
  },
  rig(stage) {
    table(stage, -4.5, 4.5, { light: 4, height: 4.1 });
    stage.props.add(block(7.7, 4.35, 0.12, paint('#fff7e6', 0.9), 0, 2.28, -0.5), ...[-3, 3].map((x) => block(0.3, 0.16, 1.1, paint(INK), x, 0.08, -0.3)));
    const copper = metal(COPPER);
    const boards = LAYOUTS.map(({ paths }) => {
      const group = new THREE.Group();
      const seen = new Set<string>();
      for (const path of paths) {
        path.slice(1).forEach((to, i) => {
          const from = path[i]!;
          const key = [from, to].join();
          if (seen.has(key)) return;
          seen.add(key);
          const link = new Link(0.035, copper);
          link.set(v(from[0], from[1], -0.12), v(to[0], to[1], -0.12));
          group.add(link.mesh);
        });
        for (const [x, y] of path) group.add(prop(new THREE.SphereGeometry(0.05, 20, 14), copper, x, y, -0.12));
      }
      stage.props.add(group);
      return { group, paths: paths.map((path) => path.map(([x, y]) => v(x, y, -0.02))) };
    });
    const cell = prop(new THREE.CylinderGeometry(0.27, 0.27, 1.5, 48).rotateZ(Math.PI / 2), paint(INK), 0, BATTERY, 0);
    const cap = prop(new THREE.CylinderGeometry(0.275, 0.275, 0.42, 48).rotateZ(Math.PI / 2), metal(BRASS), -0.55, BATTERY, 0);
    const nub = prop(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 24).rotateZ(Math.PI / 2), metal(BRASS), -0.8, BATTERY, 0);
    const volts = new Tag(0.3, { ink: CHALK, plate: '', wide: 3 }).at(0.2, BATTERY, 0.29);
    const lamps = ['A', 'B', 'C'].map((name, i) => {
      const group = new THREE.Group();
      const warm = new THREE.MeshPhysicalMaterial({ color: '#fff6dd', emissive: '#ffb52e', emissiveIntensity: 0, transparent: true, opacity: 0.82, roughness: 0.1, clearcoat: 1 });
      const bulb = clear(prop(new THREE.SphereGeometry(0.3, 40, 28), warm, 0, 0.14, 0.1));
      const base = turned([[0, -0.36], [0.1, -0.36], [0.17, -0.28], [0.17, -0.1], [0.12, -0.08]], metal(BRASS));
      base.position.z = 0.1;
      const halo = new THREE.Mesh(new THREE.CircleGeometry(1, 48), glow());
      halo.position.set(0, 0.14, -0.38);
      const label = new Tag(0.26, { wide: 4 }).at(0, -0.56, 0.3);
      group.add(bulb, base, halo, label.mesh, tag(name, 0, 0.14, 0.42, 0.26, { wide: 1, plate: '' }));
      stage.props.add(group);
      return { group, warm, halo, label, i };
    });
    const each = 26;
    const beads = new Beads(each * 3, 0.055, flat('#3c5fd8'));
    stage.props.add(cell, cap, nub, volts.mesh, beads.mesh);
    const amps = ({ wiring, resistance, voltage }: typeof SHOW) => currents(wiring, resistance, voltage);
    const long = (current: number) => 0.3 + Math.min(1, current * 0.75);
    const flows = (values: typeof SHOW) => {
      const [a, b, c] = amps(values);
      const names = ['I_A', 'I_B', 'I_C'];
      return LAYOUTS[values.wiring]!.lamps.map(([x, y], i) => arrow('current', x + 0.42, y, long([a, b, c][i]!) * 0.7, 0, names[i]));
    };
    const all = { left: -4.2, right: 4.2, bottom: -0.65, top: 5 };
    return {
      bounds: all,
      draw({ on, gone }, values) {
        const { wiring, voltage, resistance } = values;
        const watts = powers(wiring, resistance, voltage);
        const flow = amps(values);
        const layout = LAYOUTS[wiring]!;
        boards.forEach(({ group }, i) => (group.visible = i === wiring));
        volts.text = `${voltage} V`;
        for (const { group, warm, halo, label, i } of lamps) {
          const [x, y] = layout.lamps[i]!;
          group.position.set(x, y, 0);
          const light = Math.sqrt((watts[i]! * on) / 18);
          warm.emissiveIntensity = Math.min(1.5, light * 1.35);
          halo.scale.setScalar(0.4 + Math.min(1.1, light * 0.85));
          (halo.material as THREE.MeshBasicMaterial).opacity = Math.min(0.85, light);
          label.text = `${i ? OTHERS : resistance} Ω`;
        }
        for (let loop = 0; loop < 3; loop++) {
          const path = boards[wiring]!.paths[loop];
          const speed = path ? flow[layout.loops[loop]![0]!]! * 1.15 : 0;
          for (let i = 0; i < each; i++) {
            const n = loop * each + i;
            if (!path) { beads.put(n); continue; }
            const { x, y, z } = along(path, (i / each) * 17 + gone * speed + loop * 0.2);
            beads.put(n, x, y, z, 1);
          }
        }
      },
      readouts: ({ on }, { wiring, resistance, voltage }) => {
        const [a, b] = powers(wiring, resistance, voltage);
        return [
          { label: 'Lamp A', value: `${(a * on).toFixed(1)} W`, amount: (a * on) / 20 },
          { label: 'Lamps B and C', value: `${(b * on).toFixed(1)} W`, amount: (b * on) / 20 },
        ];
      },
      forces: (_, values) => flows(values),
      views: {
        split: (_, values) => {
          const [a, b, c] = amps(values);
          return { focus: around(0.4, 2.75, 3.1), forces: [arrow('current', -0.95, 2.75, long(a) * 0.8, 0, 'I_A'), arrow('current', 0.2, 2.75, 0, long(b) * 0.7, 'I_B'), arrow('current', 0.2, 2.75, 0, -long(c) * 0.7, 'I_C')] };
        },
        lampA: (_, values) => {
          const [x, y] = LAYOUTS[values.wiring]!.lamps[0]!;
          return { focus: around(x, y, 2.3), forces: flows(values).slice(0, 1) };
        },
        board: (_, values) => ({ focus: { ...all, bottom: 0.1, center: true }, forces: flows(values) }),
      },
    };
  },
});

/** Soft light on the board behind a lamp. */
function glow() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext('2d')!;
  for (let r = 64; r > 0; r -= 2) {
    pen.fillStyle = `rgb(255 178 46 / ${0.018 + 0.05 * (1 - r / 64)})`;
    pen.beginPath();
    pen.arc(64, 64, r, 0, Math.PI * 2);
    pen.fill();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
}
