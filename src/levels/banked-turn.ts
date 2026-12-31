import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { deg, G, rad } from '../physics/constants.ts';
import { disc, painted, table, Tag, TOMATO } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, post, prop } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met } from './kit.ts';

const R = 2.4;
const HALF_WIDTH = 0.72;
/** Ice, but not quite perfect. Without a trace of grip no slider could be exact enough. */
const GRIP = 0.03;
const BASE = 0.3;
const SHOW = { bank: 21, speed: 3 };

/** The bank that turns a car at this speed with no friction at all. */
export const idealBank = (speed: number) => deg(Math.atan((speed * speed) / (G * R)));

export default defineLevel({
  id: 'banked-turn',
  title: 'Banked turn',
  brief: 'The track is ice, so the tires can’t help. Tilt it until the car gets all the way round.',
  verb: 'Drive',
  overlayLabel: 'Force arrows',
  controls: {
    bank: { label: 'Bank angle', symbol: 'θ', unit: '°', min: 0, max: 45, step: 1, start: 10 },
    speed: { label: 'Speed', symbol: 'v', unit: 'm/s', min: 1, max: 5, step: 0.1, start: 3 },
  },
  every: 0.2,
  goals: [
    { id: 'round', text: 'Get the car all the way round' },
    { id: 'fast', text: 'Get round at 4 m/s or more' },
    { id: 'shallow', text: 'Get round on a bank of 10° or less' },
  ],
  steps: {
    default: [
      {
        title: 'Only two forces',
        text: 'With no friction there’s just gravity and the push from the track. The track pushes square to its surface, so tilting it tips that push toward the middle of the circle.',
        sheet: ['newton'],
        view: 'car',
        values: SHOW,
        ask: {
          question: 'Ice gives no sideways grip. What pushes the car toward the center?',
          choices: ['The tilted track', 'Gravity', 'A centrifugal force'],
          right: 0,
          because: 'The normal force leans inward because the track leans. Gravity points straight down, and nothing pushes outward.',
        },
      },
      {
        title: 'Up cancels, in is left over',
        text: 'The upward part of the track’s push holds the car against gravity. The inward part has nothing to cancel it. That’s the net force, and it points at the center.',
        math: 'F_N cos θ = mg',
        view: 'net',
        values: SHOW,
      },
      {
        title: 'The turn needs an exact amount',
        text: 'Going round a circle of radius *r* takes a net force of *mv²/r*, no more and no less. Too little bank and the car drifts up and out. Too much and it slides down.',
        sheet: ['centripetal'],
        math: 'F_N sin θ = {mv^2}/r',
        view: 'ring',
        values: SHOW,
        at: 0.1,
        scrub: 'Move the car',
      },
      {
        title: 'Bank for the speed',
        text: 'Divide by *F cos θ = mg* and the mass drops out. Every speed has one matching bank, and a faster car needs a steeper one.',
        math: ['tan θ = v^2/{gr}', 'v = sqrt{gr tan θ}'],
        view: 'net',
        values: { bank: 34, speed: 4 },
      },
    ],
  },
  plan({ bank, speed }) {
    const a = rad(bank);
    const drift = (speed * speed * Math.cos(a)) / R - G * Math.sin(a);
    const hold = GRIP * (G * Math.cos(a) + (speed * speed * Math.sin(a)) / R);
    const slide = Math.sign(drift) * Math.max(0, Math.abs(drift) - hold);
    const lap = (2 * Math.PI * R) / speed;
    const off = slide ? Math.sqrt((2 * (HALF_WIDTH - 0.12)) / Math.abs(slide)) : Infinity;
    const round = off >= lap;
    const need = idealBank(speed);
    return {
      time: Math.min(lap, off),
      at: (t) => ({ turn: (speed * t) / R, out: 0.5 * slide * t * t }),
      sounds: [{ at: 0, play: 'hum', pitch: 60 + 22 * speed, last: Math.min(lap, off) }, ...(round ? [] : [{ at: 0.6 * off, play: 'scrape' as const, last: 0.4 * off }])],
      result: {
        headline: round ? 'All the way round' : slide > 0 ? 'Slid up and over the top' : 'Slid down the bank',
        met: met({ round, fast: round && speed >= 4 - 1e-6, shallow: round && bank <= 10 && need > 0 }),
      },
    };
  },
  rig(stage) {
    table(stage, -4.3, 4.3, { depth: 7.2, light: -3.9, height: 1.7 });
    const ice = new THREE.MeshPhysicalMaterial({ color: '#e8f4fb', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide });
    const ring = prop(new THREE.BufferGeometry(), ice);
    const rims = [prop(new THREE.BufferGeometry(), metal(BRASS)), prop(new THREE.BufferGeometry(), metal(BRASS))];
    const wheel = (x: number, z: number): [THREE.BufferGeometry, string] => [new THREE.CylinderGeometry(0.075, 0.075, 0.06, 24).rotateX(Math.PI / 2).translate(x, 0.075, z), INK];
    // Drives along +x, wheels on y = 0.
    const car = painted([
      [new RoundedBoxGeometry(0.62, 0.14, 0.32, 4, 0.05).translate(0, 0.15, 0), TOMATO],
      [new RoundedBoxGeometry(0.3, 0.14, 0.26, 4, 0.05).translate(-0.04, 0.26, 0), CHALK],
      [new RoundedBoxGeometry(0.31, 0.07, 0.22, 3, 0.02).translate(-0.04, 0.265, 0), INK],
      wheel(0.19, 0.15), wheel(-0.19, 0.15), wheel(0.19, -0.15), wheel(-0.19, -0.15),
    ]);
    const label = new Tag(0.38);
    stage.props.add(ring, ...rims, car, label.mesh, post(0, 0, 0, 1.15, 0.05, metal(BRASS)), disc(0.3, 0.08, paint(INK), 0, 0.04));
    let built = -1;
    const build = (bank: number) => {
      if (built === bank) return;
      built = bank;
      const [c, s] = [Math.cos(rad(bank)), Math.sin(rad(bank))];
      const inner = new THREE.Vector2(R - HALF_WIDTH * c, BASE);
      const outer = new THREE.Vector2(R + HALF_WIDTH * c, BASE + 2 * HALF_WIDTH * s);
      ring.geometry.dispose();
      ring.geometry = new THREE.LatheGeometry([new THREE.Vector2(inner.x, 0), inner, inner.clone(), outer, outer.clone(), new THREE.Vector2(outer.x, 0)], 128);
      [inner, outer].forEach((edge, i) => {
        rims[i]!.geometry.dispose();
        rims[i]!.geometry = new THREE.TorusGeometry(edge.x, 0.03, 12, 128).rotateX(Math.PI / 2);
        rims[i]!.position.y = edge.y;
      });
    };
    /** Center of the car's body in the slice at z = 0. */
    const slice = (bank: number, out: number) => {
      const a = rad(bank);
      return { a, x: R + out * Math.cos(a) - 0.16 * Math.sin(a), y: BASE + (HALF_WIDTH + out) * Math.sin(a) + 0.16 * Math.cos(a) };
    };
    const pushes = (bank: number, out: number, unit: number) => {
      const { a, x, y } = slice(bank, out);
      return { x, y, a, both: [arrow('gravity', x, y, 0, -unit), arrow('normal', x, y, -Math.tan(a) * unit, unit)] };
    };
    const whole = { left: -4.2, right: 4.2, bottom: -1.9, top: 2.4 };
    return {
      trail: [car],
      bounds: whole,
      draw({ turn, out }, { bank }) {
        build(bank);
        const a = rad(bank);
        const r = R + out * Math.cos(a);
        car.position.set(r * Math.cos(turn), BASE + (HALF_WIDTH + out) * Math.sin(a), -r * Math.sin(turn));
        // Lean with the bank, then point along the circle.
        car.rotation.set(-a, 0, 0);
        car.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn + Math.PI / 2));
        label.text = `${bank}°`;
        label.at(0, 1.4, 0);
      },
      readouts(_, { bank, speed }) {
        const [has, needs] = [G * Math.tan(rad(bank)), (speed * speed) / R];
        return [
          { label: 'Turn the bank gives', value: `${has.toFixed(1)} m/s²`, amount: has / 11 },
          { label: 'Turn this speed needs', value: `${needs.toFixed(1)} m/s²`, amount: needs / 11 },
        ];
      },
      forces: ({ turn, out }, { bank }) => (turn < 0.05 ? pushes(bank, out, 0.8).both : []),
      drag: ({ x, y }) => ({ bank: deg(Math.atan2(y - BASE, Math.max(0.1, Math.abs(x) - R + HALF_WIDTH))) }),
      views: {
        car: ({ out }, { bank }) => {
          const { x, y, both } = pushes(bank, out, 0.8);
          return { focus: around(x - 0.1, y, 2.6), forces: both };
        },
        net: ({ out }, { bank }) => {
          const { x, y, a, both } = pushes(bank, out, 0.8);
          return { focus: around(x - 0.1, y, 2.6), forces: [...both, arrow('net', x, y, -Math.tan(a) * 0.8, 0)] };
        },
        ring: () => ({ focus: { ...whole, center: true }, forces: [] }),
      },
    };
  },
});
