import * as THREE from 'three';
import { along, Beads, block, COBALT, Coil, COPPER, Dial, flat, Link, table, Tag, TOMATO, v } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, prop } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { defineLevel, met } from './kit.ts';

const SUPPLY = 120;
const LIMIT = 15;
/** One lamp takes half an amp. */
const LAMP = 240;
const TRIPS = 1.1;
const [TOP, BOTTOM, HEATER] = [3.7, 0.75, 4.9];
const spot = (i: number) => -1.65 + i * 0.77;
const SHOW = { lamps: 4, heater: 12 };

/** Current through the breaker, in amps. Side by side, every path takes its own share. */
export const total = (lamps: number, heater: number) => SUPPLY / heater + (lamps * SUPPLY) / LAMP;

export default defineLevel({
  id: 'dont-trip-it',
  title: 'Don’t trip it',
  brief: 'Everything here is wired side by side on one 120 V circuit. The breaker cuts it off above 15 A.',
  verb: 'Switch on',
  overlayLabel: 'Current arrows',
  controls: {
    lamps: { label: 'Lamps', symbol: '', unit: '', min: 0, max: 8, step: 1, start: 2 },
    heater: { label: 'Heater', symbol: 'R', unit: 'Ω', min: 7, max: 60, step: 0.2, start: 30 },
  },
  goals: [
    { id: 'edge', text: 'Get within half an amp of tripping it' },
    { id: 'all', text: 'Do that with all 8 lamps lit' },
    { id: 'hot', text: 'Get 1500 W from the heater with 4 lamps lit' },
  ],
  steps: {
    default: [
      {
        title: 'Each path has its own current',
        text: 'Side by side means every lamp connects straight to both rails. A new lamp is a new path, and it takes nothing from the others.',
        sheet: ['current'],
        view: 'lamps',
        values: { lamps: 3, heater: 30 },
        at: 0.35,
        ask: {
          question: 'You switch on one more lamp. What happens to the current through the breaker?',
          choices: ['It grows', 'It stays the same', 'It’s shared, so it shrinks'],
          right: 0,
          because: 'The supply doesn’t have a fixed current to share out. Every new path adds its own.',
        },
      },
      {
        title: 'Everyone gets the full 120 V',
        text: 'Both ends of every path sit on the same two rails, so the voltage across each is the same. Its resistance alone decides its current: a 240 Ω lamp takes 0.5 A.',
        sheet: ['ohm'],
        math: 'I = 120/240 = 0.5  "A"',
        view: 'lamps',
        values: SHOW,
        at: 0.35,
      },
      {
        title: 'The currents add up',
        text: 'All of them have to squeeze through the breaker. Four lamps take 2 A and a 12 Ω heater takes 10 A, so the breaker carries 12 A.',
        math: ['I = I_1 + I_2 + I_3 + …', 'I = 4(0.5) + 10 = 12  "A"'],
        view: 'box',
        values: SHOW,
        at: 0.35,
      },
      {
        title: 'More paths, less resistance',
        text: 'Adding a resistor side by side makes the whole circuit easier to get through, not harder. The total is always smaller than the smallest one.',
        sheet: ['parallel'],
        math: '1/R = 1/R_1 + 1/R_2 + …',
        view: 'whole',
        values: { lamps: 8, heater: 12 },
        at: 0.35,
      },
      {
        title: 'What the breaker protects',
        text: 'The wires in the wall have a little resistance too. Twice the current heats them four times as much, so the breaker cuts in before they get dangerous.',
        sheet: ['electricPower'],
        math: 'P = I^2 R_"wire"',
        view: 'box',
        values: { lamps: 6, heater: 8 },
        at: 0.6,
        scrub: 'Move the clock',
      },
    ],
  },
  plan({ lamps, heater }) {
    const amps = total(lamps, heater);
    const trips = amps > LIMIT + 1e-9;
    const edge = !trips && amps >= LIMIT - 0.5 - 1e-9;
    const watts = SUPPLY ** 2 / heater;
    return {
      time: 2.6,
      at(t) {
        const cut = trips && t > TRIPS;
        const on = cut ? Math.exp(-14 * (t - TRIPS)) : 1 - Math.exp(-7 * t);
        return { on, lever: trips ? THREE.MathUtils.smoothstep(t, TRIPS - 0.02, TRIPS + 0.1) : 0, moved: 1.3 * Math.min(t, trips ? TRIPS : t) };
      },
      sounds: [{ at: 0, play: 'click' }, { at: 0.05, play: 'hum', pitch: 120, loud: Math.min(1, amps / 15), last: trips ? TRIPS - 0.05 : 2.4 }, ...(trips ? [{ at: TRIPS, play: 'clack' as const }] : [])],
      result: {
        headline: trips ? `Tripped at ${amps.toFixed(1)} A` : edge ? `Holding at ${amps.toFixed(1)} A, only just` : `Holding at ${amps.toFixed(1)} A, with ${(LIMIT - amps).toFixed(1)} A to spare`,
        met: met({ edge, all: edge && lamps === 8, hot: !trips && lamps >= 4 && watts >= 1500 - 1e-6 }),
      },
    };
  },
  rig(stage) {
    table(stage, -4.3, 5.9, { light: 5.3, height: 4 });
    const copper = metal(COPPER);
    const wire = (...points: [number, number][]) => points.slice(1).map(([x, y], i) => {
      const link = new Link(0.04, copper);
      link.set(v(points[i]![0], points[i]![1]), v(x, y));
      return link.mesh;
    });
    const rails = [...wire([-2.65, 2.3], [-2.4, 2.3], [-2.4, TOP], [HEATER, TOP], [HEATER, 3.2]), ...wire([-2.65, BOTTOM], [HEATER, BOTTOM], [HEATER, 1.3])];
    const lit = new THREE.MeshPhysicalMaterial({ color: '#fff1c9', emissive: '#ffb52e', emissiveIntensity: 0, roughness: 0.12, clearcoat: 1 });
    const dark = new THREE.MeshPhysicalMaterial({ color: '#d9dbe6', roughness: 0.12, clearcoat: 1 });
    const glow = flat('#ffd36b', 0.01);
    const lamps = Array.from({ length: 8 }, (_, i) => {
      const x = spot(i);
      const bulb = prop(new THREE.SphereGeometry(0.22, 36, 24), dark, x, 2.2);
      const halo = new THREE.Mesh(new THREE.CircleGeometry(0.42, 40), glow);
      halo.position.set(x, 2.2, -0.3);
      const leads = [...wire([x, TOP], [x, 2.55]), ...wire([x, 2], [x, BOTTOM])];
      stage.props.add(bulb, halo, prop(new THREE.CylinderGeometry(0.11, 0.15, 0.26, 32), metal(BRASS), x, 2.5), ...leads);
      return { bulb, halo, low: leads[1]! };
    });
    const hot = new THREE.MeshStandardMaterial({ color: '#8d6a5c', emissive: '#ff4a1c', emissiveIntensity: 0, roughness: 0.5 });
    const coil = new Coil(0.27, 9, hot, 0.045);
    coil.set(v(HEATER, 1.35), v(HEATER, 3.15));
    const ohms = new Tag(0.32, { wide: 4 }).at(HEATER, 0.36, 0.3);
    const lever = new THREE.Group();
    lever.add(block(0.26, 0.62, 0.2, paint(TOMATO), 0, 0.2, 0.1));
    const dial = new Dial(0.68, [[0, '0'], [0.25, '5'], [0.5, '10'], [0.75, '15'], [1, '20']], { target: [0.75, 1], title: 'A', sweep: Math.PI * 1.5, from: Math.PI * 1.25 }).at(-3.35, 3.6, -0.1);
    const limit = new Tag(0.3, { wide: 3, plate: '', ink: CHALK }).at(-3.35, 0.85, 0.34);
    limit.text = '15 A';
    const flow = new Beads(300, 0.05, flat(COBALT));
    stage.props.add(
      ...rails, coil.mesh, ohms.mesh, dial.group, limit.mesh, lever, flow.mesh,
      block(8.2, 3.6, 0.08, paint('#fff7e6', 0.9), 1.45, 2.2, -0.5),
      block(1.35, 2.3, 0.6, paint(INK), -3.35, 1.45), block(0.5, 1.15, 0.05, paint('#3a3566'), -3.35, 1.65, 0.31),
      ...[3.22, 1.28].map((y) => prop(new THREE.CylinderGeometry(0.34, 0.34, 0.09, 40), paint(INK), HEATER, y)),
    );
    const path = (x: number) => [v(-2.65, 2.3), v(-2.4, 2.3), v(-2.4, TOP), v(x, TOP), v(x, BOTTOM), v(-2.65, BOTTOM)];
    const paths = [...lamps.map((_, i) => path(spot(i))), path(HEATER)];
    const lengths = paths.map((points) => points.slice(1).reduce((sum, point, i) => sum + point.distanceTo(points[i]!), 0));
    const arrows = ({ lamps: count, heater }: typeof SHOW, on: number) => {
      if (on < 0.5) return [];
      const long = (amps: number) => 0.2 + amps * 0.09;
      return [
        arrow('current', -2.3, TOP, long(total(count, heater)), 0, 'I'),
        ...(count ? [arrow('current', spot(0), 3.5, 0, -long(0.5), 'I_1')] : []),
        arrow('current', HEATER, 1.15, 0, -long(SUPPLY / heater) * 0.6, 'I_h'),
      ];
    };
    const all = { left: -4.15, right: 5.75, bottom: -0.65, top: 4.45 };
    return {
      bounds: all,
      draw({ on, lever: down, moved }, { lamps: count, heater }) {
        lamps.forEach(({ bulb, halo, low }, i) => {
          bulb.material = i < count ? lit : dark;
          halo.visible = low.visible = i < count;
        });
        lit.emissiveIntensity = on * 1.2;
        glow.opacity = Math.max(0.01, on * 0.45);
        hot.emissiveIntensity = on * Math.min(1.7, SUPPLY ** 2 / heater / 1000);
        ohms.text = `heater ${heater.toFixed(1)} Ω`;
        lever.position.set(-3.35, 1.7 - down * 0.35, 0.36);
        lever.rotation.x = -0.35 + down * 0.9;
        dial.set(Math.min(1, (total(count, heater) * on) / 20));
        // One blue dot for every so many amps, so the crowd in the rail is the sum of the crowds below it.
        let used = 0;
        paths.forEach((points, i) => {
          const amps = i === 8 ? SUPPLY / heater : i < count ? 0.5 : 0;
          const gap = 1.7 / amps;
          for (let s = 0; amps && on > 0.06 && s < lengths[i]! && used < 300; s += gap) {
            const { x, y } = along(points, s + moved + i * 0.37);
            flow.put(used++, x, y, 0.06, 1);
          }
        });
        for (; used < 300; used++) flow.put(used);
      },
      readouts: ({ on }, { lamps: count, heater }) => [
        { label: 'Total current', value: `${(total(count, heater) * on).toFixed(1)} A`, amount: (total(count, heater) * on) / 20 },
        { label: 'Heater', value: `${((SUPPLY ** 2 / heater) * on).toFixed(0)} W`, amount: ((SUPPLY ** 2 / heater) * on) / 2100 },
      ],
      forces: ({ on }, values) => arrows(values, on),
      views: {
        whole: ({ on }, values) => ({ focus: { ...all, bottom: 0, center: true }, forces: arrows(values, on) }),
        lamps: ({ on }, { lamps: count }) => ({ focus: { left: -2.7, right: 1.4, bottom: 0.5, top: 4, center: true }, forces: on < 0.5 ? [] : Array.from({ length: Math.min(4, count) }, (_, i) => arrow('current', spot(i), 3.55, 0, -0.55, `I_${i + 1}`)) }),
        box: ({ on }, values) => ({ focus: { left: -4.2, right: -0.2, bottom: 0.2, top: 4.4, center: true }, forces: arrows(values, on).slice(0, 2) }),
      },
    };
  },
});
