import * as THREE from 'three';
import { ball, block, COBALT, disc, painted, table, tag, TOMATO } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, post, prop } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, record } from './kit.ts';

/** Bead: 1 µC on 15 g, so each µC at one metre pushes it with 9 mN, or 0.6 m/s². */
const PUSH = 0.6;
const MASS = 0.015;
const SPEED = 3;
const LANE = 1.7;
const AT = 2.9;
const WALL = 6.2;
const GAP = { y: 2.75, half: 0.24 };
const BODY = 0.3;
const SHOW = { charge: -2.6, height: 2.5 };

const pull = (charge: number, height: number, x: number, y: number) => {
  const [dx, dy] = [x - AT, y - height];
  const r = Math.hypot(dx, dy);
  const a = (PUSH * charge) / (r * r);
  return { ax: (a * dx) / r, ay: (a * dy) / r, r };
};

export const forceAt = (charge: number, distance: number) => (MASS * PUSH * Math.abs(charge)) / (distance * distance);

export default defineLevel({
  id: 'thread-the-field',
  title: 'Thread the field',
  brief: 'A positive bead shoots straight across, with gravity switched off. Place one charge to bend it through the gap.',
  verb: 'Shoot',
  overlayLabel: 'Electric field',
  every: 0.12,
  controls: {
    charge: { label: 'Charge', symbol: 'Q', unit: 'µC', min: -4, max: 4, step: 0.1, start: 1 },
    height: { label: 'Its height', symbol: 'y', unit: 'm', min: 0.4, max: 3.8, step: 0.05, start: 2.6 },
  },
  goals: [
    { id: 'pull', text: 'Pull the bead through the gap with a negative charge' },
    { id: 'push', text: 'Push it through with a positive charge' },
    { id: 'small', text: 'Get it through with 1.5 µC or less, of either sign' },
  ],
  steps: {
    default: [
      {
        title: 'One force, along one line',
        text: 'The charge pulls the bead straight toward itself. If both were positive it would push straight away. No other force acts here.',
        sheet: ['coulomb'],
        math: 'F = k {q Q}/r^2',
        view: 'bead',
        values: SHOW,
        at: 'near',
        ask: {
          question: 'Move the bead to half the distance from the charge. How strong is the force now?',
          choices: ['Twice as strong', 'Four times as strong', 'The same'],
          right: 1,
          because: 'The distance is squared, so half the distance means four times the force.',
        },
      },
      {
        title: 'The force bends the path',
        text: 'The bead doesn’t go where the force points. The force only changes its velocity, a bit at a time, and most of the bending happens close by.',
        math: 'Δv = F/m Δt',
        view: 'bead',
        values: SHOW,
        at: 'early',
        scrub: 'Move the bead',
      },
      {
        title: 'The field fills the whole space',
        text: 'These arrows show the push on each unit of positive charge at every spot. The field is there whether or not a bead comes past.',
        sheet: ['field', 'pointField'],
        math: 'E = F/q = k Q/r^2',
        view: 'field',
        values: SHOW,
        at: 0,
      },
      {
        title: 'Two ways to bend it up',
        text: 'A negative charge above pulls the bead up. A positive charge below pushes it up. Closer or bigger both bend it more.',
        math: 'F = qE',
        view: 'field',
        values: { charge: 2.6, height: 0.9 },
        at: 0.5,
        scrub: 'Move the bead',
      },
    ],
  },
  plan({ charge, height }) {
    let end = 'wall' as 'wall' | 'gap' | 'hit' | 'lost';
    const flight = record(
      { x: 0.2, y: LANE, vx: SPEED, vy: 0 },
      (bead, dt) => {
        const { ax, ay, r } = pull(charge, height, bead.x, bead.y);
        if (r < BODY + 0.1) { end = 'hit'; return false; }
        bead.vx += ax * dt;
        bead.vy += ay * dt;
        const before = bead.x;
        bead.x += bead.vx * dt;
        bead.y += bead.vy * dt;
        if (before < WALL && bead.x >= WALL) {
          if (Math.abs(bead.y - GAP.y) > GAP.half - 0.09) return false;
          end = 'gap';
        }
        if (bead.x > 7.6 && end === 'gap') return false;
        if (bead.x < -0.8 || bead.y < 0.1 || bead.y > 4.6) { if (end !== 'gap') end = 'lost'; return false; }
        return true;
      },
      6,
    );
    const through = end === 'gap';
    const off = flight.end.y - GAP.y;
    let near = 0;
    for (let t = 0; t < flight.time; t += 0.02) if (flight.at(t).x < AT - 0.35) near = t;
    return {
      time: flight.time,
      marks: { near, early: near * 0.4 },
      at: flight.at,
      sounds: [{ at: 0, play: 'pop', loud: 0.7 }, ...(through || end === 'lost' ? [] : [{ at: flight.time, play: 'clack' as const }])],
      result: {
        headline: through ? 'Straight through the gap' : end === 'hit' ? 'It ran into the charge' : end === 'lost' ? 'Bent right off the table' : `Hit the wall ${(Math.abs(off) * 100).toFixed(0)} cm too ${off > 0 ? 'high' : 'low'}`,
        met: met({ pull: through && charge < 0, push: through && charge > 0, small: through && Math.abs(charge) <= 1.5 + 1e-6 }),
      },
    };
  },
  rig(stage) {
    table(stage, -1.3, 8.1, { light: 7.4, height: 3.5 });
    const bead = painted([[new THREE.SphereGeometry(0.1, 32, 20), TOMATO], [new THREE.BoxGeometry(0.1, 0.025, 0.02).translate(0, 0, 0.098), CHALK], [new THREE.BoxGeometry(0.025, 0.1, 0.02).translate(0, 0, 0.098), CHALK]]);
    const [plus, minus] = [ball(BODY, paint(TOMATO)), ball(BODY, paint(COBALT))];
    const signs = [tag('+', 0, 0, BODY + 0.01, 0.42, { wide: 1, ink: CHALK, plate: '' }), tag('−', 0, 0, BODY + 0.01, 0.42, { wide: 1, ink: CHALK, plate: '' })];
    plus.add(signs[0]!);
    minus.add(signs[1]!);
    const stem = post(AT, 0, 0, 1, 0.045, metal(BRASS));
    const gun = prop(new THREE.CylinderGeometry(0.17, 0.2, 0.8, 40).rotateZ(-Math.PI / 2), paint(INK), -0.35, LANE);
    const muzzle = prop(new THREE.TorusGeometry(0.17, 0.035, 14, 40).rotateY(Math.PI / 2), metal(BRASS), 0.05, LANE);
    const enamel = paint(CHALK);
    const low = GAP.y - GAP.half;
    const high = GAP.y + GAP.half;
    const edge = (y: number) => block(0.2, 0.09, 0.95, paint(TOMATO), WALL + 0.09, y);
    stage.props.add(
      bead, plus, minus, stem, disc(0.32, 0.07, paint(INK), AT, 0.035), gun, muzzle, post(-0.35, 0, 0, LANE - 0.15, 0.06, metal(BRASS)), disc(0.3, 0.07, paint(INK), -0.35, 0.035),
      block(0.16, low, 0.9, enamel, WALL + 0.09, low / 2), block(0.16, 4.2 - high, 0.9, enamel, WALL + 0.09, (4.2 + high) / 2), edge(low - 0.02), edge(high + 0.02),
      ...[-0.42, 0.42].map((z) => post(WALL + 0.09, z, 0, 4.2, 0.03, metal(BRASS))),
    );
    const force = (x: number, y: number, { charge, height }: typeof SHOW) => {
      const { ax, ay, r } = pull(charge, height, x, y);
      const size = Math.min(1.1, Math.hypot(ax, ay) * 0.3) / Math.max(1e-6, Math.hypot(ax, ay));
      return r > 0.05 ? [arrow('electric', x, y, ax * size, ay * size, 'F')] : [];
    };
    const spots = [0.7, 1.6, 2.5, 3.4, 4.3, 5.2].flatMap((x) => [0.5, 1.3, 2.1, 2.9, 3.7].map((y) => [x, y] as const));
    const field = ({ charge, height }: typeof SHOW) =>
      spots.flatMap(([x, y]) => {
        const { ax, ay, r } = pull(charge, height, x, y);
        const size = Math.hypot(ax, ay);
        if (r < 0.6 || size < 0.05) return [];
        const long = Math.min(0.62, 0.2 + size * 0.24) / size;
        return [arrow('field', x, y, ax * long, ay * long, '')];
      });
    return {
      trail: [bead],
      runs: 2,
      bounds: { left: -1.1, right: 7.9, bottom: -0.7, top: 4.5 },
      draw({ x, y }, { charge, height }) {
        bead.position.set(x, y, 0);
        plus.visible = charge >= 0;
        minus.visible = charge < 0;
        const size = 0.55 + 0.45 * Math.sqrt(Math.abs(charge) / 4);
        for (const one of [plus, minus]) {
          one.position.set(AT, height, 0);
          one.scale.setScalar(size);
        }
        stem.scale.y = height;
        stem.position.y = height / 2;
      },
      readouts: ({ x, y, vx, vy }, { charge, height }) => {
        const newtons = forceAt(charge, pull(charge, height, x, y).r);
        return [
          { label: 'Force on the bead', value: `${(newtons * 1000).toFixed(1)} mN`, amount: newtons * 12 },
          { label: 'Bead’s speed', value: `${Math.hypot(vx, vy).toFixed(1)} m/s`, amount: Math.hypot(vx, vy) / 6 },
        ];
      },
      forces: ({ x, y }, values) => [...field(values), ...force(x, y, values)],
      drag: ({ y }) => ({ height: y }),
      views: {
        bead: ({ x, y, vx, vy }, values) => ({ focus: around(x + 0.2, y + 0.3, 2.5), forces: [...force(x, y, values), arrow('velocity', x, y, vx * 0.28, vy * 0.28)] }),
        field: ({ x, y }, values) => ({ focus: { left: 0, right: 6.2, bottom: 0.1, top: 4.1, center: true }, forces: [...field(values), ...force(x, y, values)] }),
      },
    };
  },
});
