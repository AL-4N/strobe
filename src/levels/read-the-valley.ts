import * as THREE from 'three';
import { G } from '../physics/constants.ts';
import { block, COBALT, flag, flat, Link, painted, table, TOMATO, v } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, post, sweep, wood } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near, record } from './kit.ts';

const LEFT = { x: 0, y: 3.6 };
const DIP = { x: 2.2, y: 0.4 };
const TOP = 5.6;
const OUT = { x: 8.2, y: 0.4 };
const MARK = 4.4;
const RADIUS = 0.16;
const SHOW = { speed: 4, hill: 1.6 };

/** The shape of the wire, joined from half waves so it is smooth. Height stands for potential energy per kilogram. */
export function valley(x: number, hill: number): { y: number; slope: number } {
  const blend = (a: number, b: number, from: number, to: number) => {
    const s = Math.min(1, Math.max(0, (x - a) / (b - a))) * Math.PI;
    return { y: from + ((to - from) * (1 - Math.cos(s))) / 2, slope: (((to - from) * Math.sin(s)) / 2) * (Math.PI / (b - a)) };
  };
  if (x < DIP.x) return blend(LEFT.x, DIP.x, LEFT.y, DIP.y);
  if (x < TOP) return blend(DIP.x, TOP, DIP.y, hill);
  return blend(TOP, OUT.x, hill, OUT.y);
}
const energy = (speed: number) => DIP.y + (speed * speed) / (2 * G);

export default defineLevel({
  id: 'read-the-valley',
  title: 'Read the valley',
  brief: 'The bead slides along the wire without friction, starting from the dip. The blue line shows its total energy.',
  verb: 'Let it slide',
  overlayLabel: 'Force arrows',
  every: 0.12,
  controls: {
    speed: { label: 'Start speed', symbol: 'v', unit: 'm/s', min: 0.5, max: 7, step: 0.1, start: 6 },
    hill: { label: 'Hill height', symbol: 'h', unit: 'm', min: 0.6, max: 2.8, step: 0.05, start: 1.2 },
  },
  goals: [
    { id: 'trap', text: 'Trap the bead, starting at 4 m/s or more' },
    { id: 'flag', text: 'Make it turn around right at the flag' },
    { id: 'creep', text: 'Let it escape, but barely: under 1 m/s at the top' },
  ],
  steps: {
    default: [
      {
        title: 'The slope is the force',
        text: 'Read the curve as potential energy. The force along *x* is minus its slope: steep curve, strong push, always downhill.',
        sheet: ['potentialSlope'],
        math: '{dU}/{dx} = 0  "so"  F_x = 0',
        view: 'bead',
        values: SHOW,
        at: 'climb',
        ask: {
          question: 'Where on this curve is there no force along x?',
          choices: ['Only in the dip', 'Only on top of the hill', 'In both places'],
          right: 2,
          because: 'The curve is flat in both places, so its slope is zero there.',
        },
      },
      {
        title: 'The gap is the motion',
        text: 'With no friction, total energy is a level line. From the ground up to the curve is potential energy. From the curve up to the line is kinetic.',
        sheet: ['kinetic'],
        math: 'E = K + U(x)',
        view: 'whole',
        values: SHOW,
        at: 'climb',
        scrub: 'Move the bead',
      },
      {
        title: 'Turning points',
        text: 'Where the curve meets the line, nothing is left for motion, so the bead stops and turns around. It can never go where the curve is above the line.',
        math: 'E = U(x)  "so"  v = 0',
        view: 'whole',
        values: SHOW,
        at: 'turn',
      },
      {
        title: 'Getting out',
        text: 'To escape, the line has to clear the top of the hill. What’s left over at the top is all the speed it has there.',
        math: '1/2 m v^2 > U_"top" - U_"dip"',
        view: 'hill',
        values: { speed: 5, hill: 1.6 },
        at: 'top',
      },
      {
        title: 'Two kinds of balance',
        text: 'In the dip the curve bends upward, so a nudge brings the bead back: stable. On the hill it bends downward, and a nudge sends it away: unstable.',
        math: '{d^2 U}/{dx^2} > 0  "is stable"',
        view: 'bead',
        values: { speed: 1.5, hill: 1.6 },
        at: 0.2,
        scrub: 'Nudge the bead',
      },
    ],
  },
  plan({ speed, hill }) {
    const E = energy(speed);
    const escapes = E > hill + 1e-6;
    let turn = 0;
    let top = 0;
    let far = DIP.x;
    const slide = record(
      { x: DIP.x, v: speed },
      (bead, dt, t) => {
        const { y, slope } = valley(bead.x, hill);
        const long = Math.hypot(1, slope);
        bead.v += ((-G * slope) / long) * dt;
        const spare = E - y;
        // Hold the energy steady wherever the bead is clearly moving.
        if (spare > 0.03) bead.v = Math.sign(bead.v) * Math.sqrt(2 * G * spare);
        else if (escapes) bead.v = Math.max(0.12, bead.v);
        bead.x += (bead.v / long) * dt;
        far = Math.max(far, bead.x);
        if (!turn && bead.v < 0) turn = t;
        if (!top && bead.x >= TOP) top = t;
        return escapes ? bead.x < OUT.x - 0.1 : t < 6;
      },
      12,
    );
    // The turning point, from the shape itself.
    let edge = DIP.x;
    if (!escapes) while (edge < TOP && valley(edge, hill).y < E) edge += 0.002;
    const last = Math.sqrt(2 * G * Math.max(0, E - hill));
    const onFlag = !escapes && near(edge, MARK, 0.07);
    return {
      time: slide.time,
      marks: { climb: (turn || top) * 0.62, turn: turn || slide.time, top: top || slide.time },
      at: slide.at,
      sounds: [{ at: 0, play: 'scrape', loud: 0.35, last: slide.time }],
      result: {
        headline: escapes ? `It got away, doing ${last.toFixed(1)} m/s at the top` : onFlag ? 'Turned around right at the flag' : `Trapped. It turns back ${Math.abs(edge - MARK).toFixed(2)} m ${edge < MARK ? 'before' : 'past'} the flag`,
        met: met({ trap: !escapes && speed >= 4 - 1e-6, flag: onFlag, creep: escapes && last < 1 }),
      },
    };
  },
  rig(stage) {
    table(stage, -0.9, 9, { light: 8.4, height: 3.2 });
    const bead = painted([[new THREE.SphereGeometry(RADIUS, 40, 28), TOMATO], [new THREE.TorusGeometry(RADIUS, 0.018, 12, 48), CHALK]]);
    const timber = wood('#e7bf87', '#a06a35', 3);
    timber.side = THREE.DoubleSide;
    const brass = metal(BRASS);
    brass.side = THREE.DoubleSide;
    let shape: THREE.Mesh[] = [];
    let shaped = -1;
    const line = new Link(0.028, flat(COBALT));
    stage.props.add(bead, line.mesh, flag(MARK, 2.3, TOMATO, -0.5), post(LEFT.x, 0.42, 0, LEFT.y, 0.045, paint(INK)), post(LEFT.x, -0.42, 0, LEFT.y, 0.045, paint(INK)), block(0.06, 3.7, 0.06, paint(INK), 8.5, 1.85, -0.3));
    const build = (hill: number) => {
      for (const one of shape) {
        stage.props.remove(one);
        one.geometry.dispose();
      }
      const path = Array.from({ length: 221 }, (_, i) => {
        const x = LEFT.x + ((OUT.x - LEFT.x) * i) / 220;
        const { y, slope } = valley(x, hill);
        return { x, y, z: 0, heading: Math.atan(slope) };
      });
      const rail = (z: number): [number, number][] => [[z - 0.025, -0.05], [z + 0.025, -0.05], [z + 0.025, 0.03], [z - 0.025, 0.03]];
      shape = [sweep(path, [[-0.36, -0.13], [0.36, -0.13], [0.36, -0.04], [-0.36, -0.04]], timber), sweep(path, rail(-0.36), brass), sweep(path, rail(0.36), brass)];
      stage.props.add(...shape);
    };
    const place = (x: number, hill: number) => {
      const { y, slope } = valley(x, hill);
      const a = Math.atan(slope);
      return { x: x - Math.sin(a) * (RADIUS - 0.04), y: y + Math.cos(a) * (RADIUS - 0.04), a };
    };
    const push = (x: number, hill: number, full: boolean) => {
      const spot = place(x, hill);
      const down = -Math.sin(spot.a) * 1.1;
      return [
        ...(full ? [arrow('gravity', spot.x, spot.y, 0, -0.7), arrow('normal', spot.x, spot.y, -Math.sin(spot.a) * 0.7 * Math.cos(spot.a), Math.cos(spot.a) ** 2 * 0.7)] : []),
        ...(Math.abs(down) > 0.03 ? [arrow('net', spot.x, spot.y, down * Math.cos(spot.a), down * Math.sin(spot.a), '−dU/dx')] : []),
      ];
    };
    const share = (x: number, { speed, hill }: typeof SHOW) => {
      const { y } = valley(x, hill);
      const gap = energy(speed) - y;
      return [arrow('length', x, 0, 0, y, 'U'), ...(gap > 0.05 ? [arrow('velocity', x, y, 0, gap, 'K')] : [])];
    };
    const all = { left: -0.7, right: 8.8, bottom: -0.7, top: 4.1 };
    return {
      trail: [bead],
      bounds: all,
      draw({ x }, { speed, hill }) {
        if (shaped !== hill) {
          shaped = hill;
          build(hill);
        }
        const spot = place(x, hill);
        bead.position.set(spot.x, spot.y, 0);
        bead.rotation.z = -(x - DIP.x) / RADIUS;
        const level = Math.min(3.75, energy(speed));
        line.set(v(-0.1, level, -0.3), v(8.5, level, -0.3));
      },
      readouts({ x }, { speed, hill }) {
        const { y } = valley(x, hill);
        return [
          { label: 'Moving energy', value: `${(G * Math.max(0, energy(speed) - y)).toFixed(1)} J/kg`, amount: Math.max(0, energy(speed) - y) / 2.6 },
          { label: 'Stored energy', value: `${(G * y).toFixed(1)} J/kg`, amount: y / 3 },
        ];
      },
      forces: ({ x }, { hill }) => push(x, hill, true),
      drag: ({ x, y }) => (Math.abs(x - TOP) < 1.4 ? { hill: y } : {}),
      views: {
        bead: ({ x }, { hill }) => ({ focus: around(x, valley(x, hill).y + 0.3, 2.6), forces: push(x, hill, true) }),
        whole: ({ x }, values) => ({ focus: { ...all, bottom: -0.2, center: true }, forces: share(x, values) }),
        hill: ({ x }, values) => ({ focus: around(TOP, values.hill * 0.6 + 0.2, 3), forces: share(x, values) }),
      },
    };
  },
});
