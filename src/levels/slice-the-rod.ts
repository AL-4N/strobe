import * as THREE from 'three';
import { Board, disc, table, TOMATO } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, post, prop } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met } from './kit.ts';

const MASS = 1.2;
const MOST = 20;
/** The rod lines up with the graph above it, so each bar sits over its own slice. */
const LONG = 4.783;
const FROM = -2.217;
const ROD = 0.85;
const TIME = 3.4;
const SHOW = { slices: 4, axis: 0 };

/** Every slice treated as a point at its own middle. */
export function sliced(slices: number, axis: number) {
  let sum = 0;
  for (let i = 0; i < slices; i++) sum += (MASS / slices) * ((i + 0.5) / slices - axis) ** 2;
  return sum;
}
export const exact = (axis: number) => MASS * (1 / 12 + (axis - 0.5) ** 2);

export default defineLevel({
  id: 'slice-the-rod',
  title: 'Slice the rod',
  brief: 'How hard is this 1.2 kg, 1 m rod to spin? Cut it into slices, treat each slice as a point, and add them up.',
  verb: 'Add them up',
  overlayLabel: 'Distance arrows',
  controls: {
    slices: { label: 'Slices', symbol: 'N', unit: '', min: 1, max: MOST, step: 1, start: 2 },
    axis: { label: 'Axis at', symbol: 'x', unit: 'm', min: 0, max: 1, step: 0.05, start: 0.2 },
  },
  goals: [
    { id: 'close', text: 'Get within 1% of the true value' },
    { id: 'easy', text: 'Do it with the axis where the rod is easiest to spin' },
    { id: 'few', text: 'Get within 1% using only 5 slices' },
  ],
  steps: {
    default: [
      {
        title: 'One slice',
        text: 'A small piece of mass resists spinning by its mass times its distance from the axis, squared. The same piece counts for more farther out.',
        math: 'ΔI = Δm r^2',
        view: 'rod',
        values: SHOW,
        at: 0.12,
        ask: {
          question: 'A slice moves out to twice its distance from the axis. How much more does it add?',
          choices: ['The same', 'Twice as much', 'Four times as much'],
          right: 2,
          because: 'The distance is squared, and two squared is four.',
        },
      },
      {
        title: 'Add up the slices',
        text: 'Each bar is one slice, as tall as *r²*. Together they roughly cover the area under the curve. The corners that stick out and the gaps that are missed almost cancel.',
        sheet: ['inertia'],
        math: 'I ≈ ∑ M/N r_i^2',
        view: 'graph',
        values: SHOW,
        at: 0.7,
        scrub: 'Count them',
      },
      {
        title: 'Thinner and thinner',
        text: 'With more slices the steps disappear into the curve. In the limit, the sum becomes an integral.',
        sheet: ['inertiaIntegral'],
        math: ['dm = M/L dx', 'I = M/L ∫ x^2 dx'],
        view: 'graph',
        values: { slices: 20, axis: 0 },
        at: 1,
      },
      {
        title: 'Middle or end',
        text: 'Put the axis at the middle and nothing is farther than half a meter away. The same rod is then four times easier to spin than around its end.',
        math: ['M/L ∫_{-L/2}^{L/2} x^2 dx = 1/12 ML^2', 'M/L ∫_0^L x^2 dx = 1/3 ML^2'],
        view: 'whole',
        values: { slices: 20, axis: 0.5 },
        at: 1,
      },
      {
        title: 'Anywhere else',
        text: 'Moving the axis a distance *d* from the center always adds *Md²*. That’s the parallel axis theorem, and it’s why the center is always the easiest place.',
        sheet: ['parallelAxis'],
        math: '1/12 ML^2 + M par{L/2}^2 = 1/3 ML^2',
        view: 'whole',
        values: { slices: 20, axis: 0.2 },
        at: 1,
      },
    ],
  },
  plan({ slices, axis }) {
    const [sum, truth] = [sliced(slices, axis), exact(axis)];
    const off = Math.abs(sum - truth) / truth;
    const close = off <= 0.01 + 1e-9;
    return {
      time: TIME,
      at: (t) => ({ counted: Math.min(1, t / 1.8) * slices, turn: t > 1.8 ? 0.36 * Math.sin((t - 1.8) * (2.1 / Math.sqrt(truth))) * Math.exp(-(t - 1.8) * 0.9) : 0 }),
      sounds: Array.from({ length: Math.min(24, slices) }, (_, n) => ({ at: ((n + 1) / Math.min(24, slices)) * 1.8, play: 'tick', loud: 0.7 })),
      result: {
        headline: close ? `${sum.toFixed(3)} kg·m², within 1% of the true value` : `${sum.toFixed(3)} kg·m², ${(off * 100).toFixed(0)}% short of the true value`,
        met: met({ close, easy: close && Math.abs(axis - 0.5) < 1e-6, few: close && slices <= 5 }),
      },
    };
  },
  rig(stage) {
    table(stage, -3.4, 3.9, { light: 3.4, height: 3.6 });
    const board = new Board({ at: [0, 3.05], size: [5.6, 2.4], x: { from: 0, to: 1, label: 'along the rod (m)', every: 0.2 }, y: { from: 0, to: 1.05, label: 'r² (m²)' } });
    const spinner = new THREE.Group();
    spinner.position.y = ROD;
    const paints = [paint(TOMATO), paint(CHALK)];
    const lit = [paint(TOMATO), paint(CHALK)];
    for (const one of lit) one.emissive.set('#ff9a5c').multiplyScalar(0.22);
    const pieces = Array.from({ length: MOST }, (_, i) => {
      const piece = prop(new THREE.CylinderGeometry(0.17, 0.17, 1, 40).rotateZ(Math.PI / 2), paints[i % 2]!);
      const dot = prop(new THREE.SphereGeometry(0.075, 24, 16), paint(INK));
      dot.scale.z = 0.5;
      spinner.add(piece, dot);
      return { piece, dot };
    });
    const pin = new THREE.Group();
    pin.add(post(0, 0, 0, ROD + 0.42, 0.05, metal(BRASS)), disc(0.36, 0.09, paint(INK), 0, 0.045), prop(new THREE.SphereGeometry(0.085, 28, 20), metal(BRASS), 0, ROD + 0.44));
    stage.props.add(board.group, spinner, pin);
    const at = (x: number) => FROM + x * LONG;
    const arm = (i: number, { slices, axis }: typeof SHOW) => arrow('length', at(axis), ROD + 0.27, ((i + 0.5) / slices - axis) * LONG, 0, 'r');
    const all = { left: -3.2, right: 3.7, bottom: -0.7, top: 4.6 };
    return {
      bounds: all,
      draw({ counted, turn }, { slices, axis }) {
        pin.position.x = spinner.position.x = at(axis);
        spinner.rotation.y = turn;
        pieces.forEach(({ piece, dot }, i) => {
          piece.visible = dot.visible = i < slices;
          const x = ((i + 0.5) / slices - axis) * LONG;
          piece.position.x = x;
          piece.scale.x = LONG / slices - (slices > 1 ? 0.02 : 0);
          piece.material = (i < counted ? lit : paints)[i % 2]!;
          dot.position.set(x, 0, 0.15);
          dot.scale.setScalar(Math.min(1, 6 / slices + 0.35));
        });
        board.draw((plot) => {
          for (let i = 0; i < Math.min(slices, Math.floor(counted + 1e-6)); i++) {
            const r2 = ((i + 0.5) / slices - axis) ** 2;
            plot.area([[i / slices, r2], [(i + 1) / slices, r2]], i % 2 ? 'rgb(60 95 216 / 0.34)' : 'rgb(60 95 216 / 0.5)');
          }
          plot.curve(Array.from({ length: 81 }, (_, i) => [i / 80, (i / 80 - axis) ** 2]), TOMATO, { width: 7 });
        });
      },
      readouts: ({ counted }, { slices, axis }) => {
        let sum = 0;
        for (let i = 0; i < Math.min(slices, Math.floor(counted + 1e-6)); i++) sum += (MASS / slices) * ((i + 0.5) / slices - axis) ** 2;
        return [
          { label: 'Your sum', value: `${sum.toFixed(3)} kg·m²`, amount: sum / 0.4 },
          { label: 'True value', value: `${exact(axis).toFixed(3)} kg·m²`, amount: exact(axis) / 0.4 },
        ];
      },
      forces: (_, values) => [arm(values.slices - 1, values)],
      drag: ({ x }) => ({ axis: (x - FROM) / LONG }),
      views: {
        rod: (_, values) => ({ focus: around(0.2, ROD + 0.3, 3.3, 1.75), forces: [arm(values.slices - 1, values)] }),
        graph: () => ({ focus: { left: -3, right: 3, bottom: 0.3, top: 4.4, center: true }, forces: [] }),
        whole: (_, { axis }) => ({ focus: { ...all, center: true }, forces: Math.abs(axis - 0.5) > 0.01 ? [arrow('length', at(axis), ROD + 0.3, (0.5 - axis) * LONG, 0, 'd')] : [] }),
      },
    };
  },
});
