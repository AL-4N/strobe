import * as THREE from 'three';
import { Beads, block, clear, COBALT, COPPER, Dial, disc, glass, Link, table, Tag, TOMATO, tube, v } from '../stage/parts.ts';
import { BRASS, INK, metal, paint, post, prop } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

const SUPPLY = 12;
/** Empty capacitance in picofarads. */
const EMPTY = 100;
const [LEFT, RIGHT] = [0.4, 4.4];
const [LOW, HIGH] = [1.2, 2.5];
const WIDE = RIGHT - LEFT;
const SHOW = { kappa: 4, inside: 0.5, battery: 1 };

/** Capacitance compared with empty plates, for a slab pushed part of the way in. */
export const gain = (kappa: number, inside: number) => 1 + (kappa - 1) * inside;

export default defineLevel({
  id: 'slide-it-in',
  title: 'Slide it in',
  brief: 'A charged capacitor is waiting. Pick a slab and how far to slide it in, with the battery left on or taken off.',
  verb: 'Slide it',
  overlayLabel: 'Field and force',
  controls: {
    kappa: { label: 'Slab', symbol: 'κ', unit: '', min: 1, max: 6, step: 0.5, start: 2.5 },
    inside: { label: 'Pushed in', symbol: '', unit: '', min: 0, max: 1, step: 0.05, start: 0.4 },
    battery: { label: 'Battery', symbol: '', unit: '', min: 0, max: 1, step: 1, start: 1, names: ['Off', 'On'] },
  },
  goals: [
    { id: 'triple', text: 'Triple the capacitance' },
    { id: 'half', text: 'Halve the stored energy' },
    { id: 'twice', text: 'Double the stored energy' },
  ],
  steps: {
    default: [
      {
        title: 'Charges in the slab shift',
        text: 'The slab is an insulator, but its molecules turn to line up with the field. That leaves charge on its faces, which undoes part of the field inside.',
        sheet: ['dielectric'],
        math: 'E = E_0/κ',
        view: 'plates',
        values: { kappa: 4, inside: 0.5, battery: 0 },
        at: 1,
        ask: {
          question: 'The battery is disconnected. You slide the slab in. What happens to the voltage between the plates?',
          choices: ['It goes up', 'It goes down', 'It can’t change'],
          right: 1,
          because: 'The charge is stuck on the plates, and the slab weakens the field between them. A weaker field over the same gap means less voltage.',
        },
      },
      {
        title: 'Room for more charge',
        text: 'Weaker field for the same charge means the plates can hold more charge for each volt. A slab partway in acts like two capacitors side by side.',
        sheet: ['plates', 'capacitorsBeside'],
        math: 'C = C_0 [1 + (κ - 1)s]',
        view: 'whole',
        values: SHOW,
        at: 1,
        scrub: 'Slide the slab',
      },
      {
        title: 'Battery off: energy drops',
        text: 'The charge can’t leave, so a bigger capacitance means less energy. The missing energy pulled the slab in.',
        sheet: ['capacitance', 'capacitorEnergy'],
        math: 'U = Q^2/{2C}',
        view: 'whole',
        values: { kappa: 2, inside: 1, battery: 0 },
        at: 1,
      },
      {
        title: 'Battery on: energy rises',
        text: 'Now the voltage is held and the battery sends in more charge. The stored energy goes up with the capacitance, and the battery pays for it.',
        math: 'U = 1/2 CV^2',
        view: 'whole',
        values: { kappa: 2, inside: 1, battery: 1 },
        at: 1,
      },
      {
        title: 'Always pulled in',
        text: 'The field bulges at the edge of the plates and tugs on the slab. Battery on or off, the pull is inward. You’d have to work to take the slab out.',
        math: 'F = 1/2 V^2 {dC}/{dx}',
        view: 'edge',
        values: { kappa: 4, inside: 0.4, battery: 1 },
        at: 1,
      },
    ],
  },
  plan({ kappa, inside, battery }) {
    const c = gain(kappa, inside);
    const u = battery ? c : 1 / c;
    return {
      time: 2.4,
      at: (t) => {
        const s = inside * THREE.MathUtils.smoothstep(t, 0.15, 2);
        const now = gain(kappa, s);
        return { t, s, c: now, volts: battery ? SUPPLY : SUPPLY / now, charge: battery ? now : 1, energy: battery ? now : 1 / now };
      },
      sounds: [{ at: 0.15, play: 'scrape', last: 1.85, loud: 0.6 }],
      result: {
        headline: `${c.toFixed(2).replace(/\.?0+$/, '')} times the capacitance, ${u.toFixed(2).replace(/\.?0+$/, '')} times the energy`,
        met: met({ triple: near(c, 3, 0.03), half: near(u, 0.5, 0.01), twice: near(u, 2, 0.02) }),
      },
    };
  },
  rig(stage) {
    table(stage, -3.2, 7.4, { light: 6.9, height: 3.7 });
    const copper = metal(COPPER);
    const slabs = clear(block(WIDE, HIGH - LOW - 0.2, 1.1, glass('#8fd6ff', 0.62)));
    const core = clear(block(WIDE - 0.02, 0.03, 1.12, paint('#5bb4ea')));
    const label = new Tag(0.32, { wide: 3 });
    const plates = [block(WIDE, 0.1, 1.2, metal('#c9cedb'), (LEFT + RIGHT) / 2, HIGH), block(WIDE, 0.1, 1.2, metal('#c9cedb'), (LEFT + RIGHT) / 2, LOW)];
    const plus = new Beads(48, 0.055, paint(TOMATO));
    const minus = new Beads(48, 0.055, paint(COBALT));
    const cell = [prop(new THREE.CylinderGeometry(0.28, 0.28, 0.95, 48), paint(INK), -2.2, 0.55), prop(new THREE.CylinderGeometry(0.285, 0.285, 0.3, 48), metal(BRASS), -2.2, 1.17), prop(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 24), metal(BRASS), -2.2, 1.36)];
    const volts = new Tag(0.3, { ink: '#ffffff', plate: '' }).at(-2.2, 0.55, 0.3);
    volts.text = `${SUPPLY} V`;
    const lever = new Link(0.045, metal(BRASS));
    const dial = new Dial(0.62, [[0, '0'], [0.5, '6'], [1, '12']], { title: 'volts', sweep: Math.PI * 1.2, from: Math.PI * 1.1 }).at(-1, 3.1, -0.3);
    stage.props.add(
      slabs, core, label.mesh, ...plates, plus.mesh, minus.mesh, ...cell, volts.mesh, lever.mesh, dial.group,
      tube([v(-2.2, 1.4), v(-2.2, 1.9), v(-2, 2.12), v(-1.75, 2.12)], 0.035, copper), tube([v(-1.05, 2.12), v(-0.5, 2.12), v(-0.1, 2.5), v(0.45, HIGH)], 0.035, copper), tube([v(-1.85, 0.3), v(-1.3, 0.25), v(-0.3, 0.5), v(0.45, LOW)], 0.035, copper),
      ...[-1.75, -1.05].map((x) => prop(new THREE.SphereGeometry(0.07, 24, 16), metal(BRASS), x, 2.12)),
      post(-1, -0.4, 0, 2.5, 0.04, metal(BRASS)), ...[LEFT + 0.3, RIGHT - 0.3].flatMap((x) => [post(x, -0.45, 0, HIGH, 0.045, paint(INK)), disc(0.2, 0.06, paint(INK), x, 0.03, -0.45)]),
      block(3, 0.06, 0.7, paint('#fff7e6', 0.8), 5.8, LOW + 0.05), ...[4.6, 7].map((x) => post(x, 0, 0, LOW + 0.03, 0.045, paint(INK))),
    );
    /** The slab comes in from the right. */
    const edge = (s: number) => RIGHT - s * WIDE;
    const middle = (LOW + HIGH) / 2;
    const field = (s: number, volts: number, kappa: number) =>
      [0.1, 0.3, 0.5, 0.7, 0.9].map((part) => {
        const x = LEFT + part * WIDE;
        const inside = x > edge(s);
        // Voltage sets the total field. Inside the slab part of it is undone by the slab's own charge, made up by extra charge on the plates.
        const long = 0.25 + 0.7 * (volts / SUPPLY);
        return arrow('field', x, HIGH - 0.12, 0, -long, inside || part > 0.1 ? '' : 'E');
      }).filter(() => kappa > 0);
    const pull = (s: number, volts: number, kappa: number) => (s > 0.01 && s < 0.995 && kappa > 1 ? [arrow('electric', edge(s), middle, -(0.3 + 0.13 * (kappa - 1) * (volts / SUPPLY) ** 2), 0, 'F')] : []);
    const all = { left: -3, right: 7.2, bottom: -0.7, top: 4.1 };
    return {
      bounds: all,
      draw({ s, charge, volts: now }, { kappa, battery }) {
        const x = edge(s) + WIDE / 2;
        slabs.position.set(x, middle, 0);
        core.position.set(x, middle, 0);
        (slabs.material as THREE.MeshPhysicalMaterial).opacity = 0.25 + kappa * 0.075;
        label.at(x, middle, 0.62).text = `κ = ${kappa}`;
        lever.set(v(-1.75, 2.12), battery ? v(-1.05, 2.12) : v(-1.2, 2.62));
        dial.set(now / SUPPLY);
        const count = Math.round(charge * 8);
        // Charge crowds where the slab is, because the same voltage needs more of it there.
        const here = kappa * s;
        const total = here + (1 - s);
        for (let i = 0; i < 48; i++) {
          if (i >= count) { plus.put(i); minus.put(i); continue; }
          const share = ((i + 0.5) / count) * total;
          const at = share < here ? RIGHT - (share / kappa) * WIDE : edge(s) - (share - here) * WIDE;
          const z = 0.45 - (i % 3) * 0.32;
          plus.put(i, at, HIGH + 0.09, z, 1);
          minus.put(i, at, LOW - 0.09, z, 1);
        }
      },
      readouts: ({ c, energy }) => [
        { label: 'Capacitance', value: `${(EMPTY * c).toFixed(0)} pF`, amount: c / 6 },
        { label: 'Stored energy', value: `${((EMPTY * SUPPLY * SUPPLY * energy) / 2000).toFixed(1)} nJ`, amount: energy / 6 },
      ],
      forces: ({ s, volts: now }, { kappa }) => [...field(s, now, kappa), ...pull(s, now, kappa)],
      drag: ({ x }) => ({ inside: (RIGHT + 0.4 - x) / WIDE }),
      views: {
        plates: ({ s, volts: now }, { kappa }) => ({ focus: around((LEFT + RIGHT) / 2, middle, 3.1), forces: field(s, now, kappa) }),
        whole: ({ s, volts: now }, { kappa }) => ({ focus: { ...all, right: 6.6, bottom: 0, center: true }, forces: pull(s, now, kappa) }),
        edge: ({ s, volts: now }, { kappa }) => ({ focus: around(edge(s) + 0.4, middle, 2.6), forces: [...pull(s, now, kappa), ...field(s, now, kappa)] }),
      },
    };
  },
});
