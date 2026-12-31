import * as THREE from 'three';
import { Board, COBALT, disc, table, TOMATO } from '../stage/parts.ts';
import { BRASS, INK, metal, paint, prop } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near, record } from './kit.ts';
import type { Bounds } from './types.ts';

/** The rod lines up with the graph above it, so each part sits under its own density. */
const LONG = 5.17;
const FROM = -2.4;
const PIVOT = 1.05;
const G = 9.8;
/** The slice picked out in the walkthrough, as a share of the rod. */
const SLICE = 0.8;
const SHOW = { left: 1, right: 4, pivot: 0.6 };

/** Mass and balance point of a 1 m rod whose density runs evenly from one end's to the other's. */
export const rodMass = (left: number, right: number) => (left + right) / 2;
export const balance = (left: number, right: number) => (left + 2 * right) / (3 * (left + right));
/** How hard it is to turn about a point, in kg·m². */
const inertia = (left: number, right: number, p: number) => {
  const slope = right - left;
  return left / 3 + slope / 4 - 2 * p * (left / 2 + slope / 3) + p * p * rodMass(left, right);
};
const thick = (density: number) => Math.max(0.025, 0.125 * Math.sqrt(density));

export default defineLevel({
  id: 'not-in-the-middle',
  title: 'Not in the middle',
  brief: 'This 1 m rod is heavier at one end, and its density changes evenly along the way. Put the stand where the rod balances.',
  verb: 'Let go',
  overlayLabel: 'Weight arrows',
  controls: {
    left: { label: 'Left', symbol: 'λ₁', unit: 'kg/m', min: 0, max: 5, step: 0.1, start: 2 },
    right: { label: 'Right', symbol: 'λ₂', unit: 'kg/m', min: 0.5, max: 5, step: 0.1, start: 4 },
    pivot: { label: 'Stand at', symbol: 'x', unit: 'm', min: 0, max: 1, step: 0.01, start: 0.5 },
  },
  goals: [
    { id: 'level', text: 'Balance the rod' },
    { id: 'four', text: 'Balance one that’s four times as dense at one end' },
    { id: 'far', text: 'Balance one more than 15 cm from its middle' },
  ],
  steps: {
    default: [
      {
        title: 'One thin slice',
        text: 'Density here means mass per meter. A slice of width *dx* is so thin that its density hardly changes, so its mass is just density times width.',
        sheet: ['lineDensity'],
        math: 'dm = λ(x) dx',
        view: 'slice',
        values: SHOW,
        at: 0,
        ask: {
          question: 'The rod gets steadily denser toward the right. Where does it balance?',
          choices: ['In the middle', 'Right of the middle', 'At the heavy end'],
          right: 1,
          because: 'There’s more mass on the right, so the balance point moves that way. But the mass on the left still counts, and it’s farther out.',
        },
      },
      {
        title: 'Add up the mass',
        text: 'Every slice is a thin strip under the density graph. The area of the whole shape is the mass of the rod.',
        math: 'M = ∫_0^L λ dx',
        view: 'graph',
        values: SHOW,
        at: 0,
      },
      {
        title: 'Weigh each slice by where it is',
        text: 'The balance point is the average position of the mass. Multiply each slice by its *x*, add them all, and divide by the total.',
        sheet: ['centerOfMass'],
        math: 'x_"cm" = 1/M ∫_0^L xλ dx',
        view: 'rod',
        values: SHOW,
        at: 0,
      },
      {
        title: 'Work it out',
        text: 'The density climbs in a straight line from *λ*₁ to *λ*₂. Put that line in, do both integrals, and most of it cancels.',
        math: 'x_"cm" = {L(λ_1 + 2λ_2)}/{3(λ_1 + λ_2)}',
        view: 'center',
        values: SHOW,
        at: 1,
      },
      {
        title: 'As far as it can go',
        text: 'With nothing at all at the thin end, the graph is a triangle and the rod balances two-thirds of the way along. No straight-line density can beat that.',
        math: 'x_"cm" = 2/3 L',
        view: 'whole',
        values: { left: 0, right: 5, pivot: 0.67 },
        at: 1,
      },
    ],
  },
  plan({ left, right, pivot }) {
    const middle = balance(left, right);
    const level = near(middle, pivot, 0.005);
    // It stops when an end reaches the table.
    const reach = middle > pivot ? 1 - pivot : pivot;
    const limit = Math.asin(Math.min(0.95, (PIVOT - 0.3) / (reach * LONG)));
    const turning = (rodMass(left, right) * G * (middle - pivot)) / inertia(left, right, pivot);
    const fall = level ? undefined : record({ tilt: 0, spin: 0 }, (s, dt) => {
      s.spin += turning * Math.cos(s.tilt) * dt;
      s.tilt += s.spin * dt;
      return Math.abs(s.tilt) < limit;
    });
    const falls = fall?.time ?? 0;
    const off = Math.abs(middle - pivot);
    const ratio = Math.max(left, right) / Math.max(1e-9, Math.min(left, right));
    return {
      // Close calls tip slowly, and a little stillness at the end shows it has landed.
      time: fall ? falls + 0.3 : 2.4,
      at: (t) => ({ tilt: fall ? (t >= falls ? Math.sign(turning) * limit : fall.at(t).tilt) : 0.035 * Math.sin(t * 5) * Math.exp(-t * 1.6) }),
      sounds: [{ at: 0, play: 'tick', loud: 0.6 }, ...(fall ? [{ at: falls, play: 'thud' as const, loud: 0.8 }] : [{ at: 1.9, play: 'ping' as const }])],
      result: {
        headline: level ? `Balanced, ${(Math.abs(middle - 0.5) * 100).toFixed(0)} cm from the middle` : `It tipped ${middle > pivot ? 'right' : 'left'}. The stand was ${off < 0.02 ? 'only just' : off < 0.08 ? 'a little' : 'well'} off`,
        met: met({ level, four: level && near(ratio, 4, 0.02), far: level && Math.abs(pivot - 0.5) > 0.15 + 1e-9 }),
      },
    };
  },
  rig(stage) {
    table(stage, -3.9, 4, { light: 3.7, height: 3.5 });
    const board = new Board({ at: [0, 3.25], size: [6, 2.1], x: { from: 0, to: 1, label: 'along the rod (m)', every: 0.2 }, y: { from: 0, to: 5.2, label: 'density (kg/m)', every: 1 } });
    // One tapered bar. Its thickness follows the density, because it's the same metal all the way along.
    const shape = new THREE.CylinderGeometry(1, 1, LONG, 56, 40).rotateZ(-Math.PI / 2).translate(LONG / 2, 0, 0);
    const base = Float32Array.from(shape.getAttribute('position').array);
    const turner = new THREE.Group();
    turner.position.set(0, PIVOT, 0);
    const bar = prop(shape, metal('#c9744a'));
    turner.add(bar);
    const stand = new THREE.Group();
    stand.add(prop(new THREE.ConeGeometry(0.32, 0.78, 4, 1).rotateY(Math.PI / 4), paint(TOMATO), 0, 0.45), disc(0.42, 0.08, paint(INK), 0, 0.04), prop(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 28).rotateX(Math.PI / 2), metal(BRASS), 0, 0.83));
    // One slice, picked out for the close-ups.
    const slice = prop(new THREE.CylinderGeometry(1, 1, 0.09, 48).rotateZ(Math.PI / 2), paint(TOMATO));
    turner.add(slice);
    stage.props.add(board.group, turner, stand);
    let shown = '';
    const at = (x: number) => FROM + x * LONG;
    const pulls = ({ tilt }: { tilt: number }, { left, right, pivot }: typeof SHOW) => [0.1, 0.3, 0.5, 0.7, 0.9].map((x) => {
      const d = (x - pivot) * LONG;
      return arrow('gravity', at(pivot) + d * Math.cos(tilt), PIVOT - d * Math.sin(tilt), 0, -0.12 - (left + (right - left) * x) * 0.13, '');
    });
    const cm = ({ tilt }: { tilt: number }, { left, right, pivot }: typeof SHOW) => {
      const d = (balance(left, right) - pivot) * LONG;
      return [arrow('gravity', at(pivot) + d * Math.cos(tilt), PIVOT - d * Math.sin(tilt), 0, -0.8, 'Mg'), arrow('length', at(0), PIVOT + 0.5, balance(left, right) * LONG, 0, 'x_cm')];
    };
    const whole = { left: -2.9, right: 3.2, bottom: 0, top: 2, center: true };
    const pick = ({ left, right, pivot }: typeof SHOW, focus: Bounds) => {
      board.group.visible = false;
      const size = thick(left + (right - left) * SLICE) + 0.012;
      slice.visible = true;
      slice.scale.set(1, size, size);
      slice.position.set((SLICE - pivot) * LONG, bar.position.y, 0);
      return { focus, forces: [arrow('length', at(0), PIVOT + 0.5, SLICE * LONG, 0, 'x'), arrow('gravity', at(SLICE), PIVOT - 0.1, 0, -0.55, 'g dm')] };
    };
    const all = { left: -3.8, right: 3.9, bottom: -0.65, top: 4.7 };
    return {
      bounds: all,
      drag: ({ x }) => ({ pivot: (x - FROM) / LONG }),
      draw({ tilt }, { left, right, pivot }) {
        board.group.visible = true;
        slice.visible = false;
        stand.position.x = turner.position.x = at(pivot);
        turner.rotation.z = -tilt;
        bar.position.set(-pivot * LONG, thick(left + (right - left) * pivot) - 0.17, 0);
        const key = `${left},${right}`;
        if (key !== shown) {
          shown = key;
          const place = shape.getAttribute('position');
          for (let i = 0; i < place.count; i++) {
            const [x, y, z] = [base[i * 3]!, base[i * 3 + 1]!, base[i * 3 + 2]!];
            const r = thick(left + ((right - left) * x) / LONG);
            place.setXYZ(i, x, y * r, z * r);
          }
          place.needsUpdate = true;
          shape.computeVertexNormals();
        }
        board.draw((plot) => {
          plot.area([[0, left], [1, right]], '#f7c9ae');
          plot.curve([[0, left], [1, right]], COBALT);
          plot.curve([[pivot, 0], [pivot, 5.2]], TOMATO, { dash: true, width: 7 });
        });
      },
      readouts: ({ tilt }, { left, right }) => [
        { label: 'Mass', value: `${rodMass(left, right).toFixed(2)} kg`, amount: rodMass(left, right) / 5 },
        { label: 'Tilt', value: `${Math.abs((tilt * 180) / Math.PI).toFixed(0)}°`, amount: Math.abs(tilt) / 0.5 },
      ],
      forces: pulls,
      views: {
        slice: (_, values) => pick(values, around(at(SLICE) - 0.2, PIVOT, 1.7)),
        rod: (_, values) => pick(values, whole),
        center: (state, values) => {
          board.group.visible = false;
          return { focus: whole, forces: cm(state, values) };
        },
        graph: () => ({ focus: board.frame, forces: [] }),
        whole: (state, values) => ({ focus: { ...all, bottom: 0, center: true }, forces: cm(state, values) }),
      },
    };
  },
});
