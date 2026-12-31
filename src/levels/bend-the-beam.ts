import * as THREE from 'three';
import { deg, rad } from '../physics/constants.ts';
import { block, clear, flat, glass, table, Tag, TOMATO, Trace, v } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, post, prop } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

/** Where the beam meets the surface. */
const SPOT = { x: 2.5, y: 2.05 };
const ARM = 1.72;
/** The red target sits at this angle in the air, the green one at this angle under the surface. */
const RED = { angle: 50, away: 2.55 };
const GREEN_AT = { angle: 45, away: 2.35 };
const GREEN = '#2fae6b';
const SHOW = { angle: 35, index: 1.33 };

/** The angle light leaves at, in degrees from the vertical, or undefined if it can't get out. */
export function leaves(angle: number, index: number) {
  const s = index * Math.sin(rad(angle));
  return s <= 1 ? deg(Math.asin(s)) : undefined;
}

/** The share of the light that bounces back off the surface. */
export function bounced(angle: number, index: number) {
  const out = leaves(angle, index);
  if (out === undefined) return 1;
  const [a, b] = [Math.cos(rad(angle)), Math.cos(rad(out))];
  return (((index * a - b) / (index * a + b)) ** 2 + ((index * b - a) / (index * b + a)) ** 2) / 2;
}

export default defineLevel({
  id: 'bend-the-beam',
  title: 'Bend the beam',
  brief: 'A laser shines up from inside a tank and bends as it leaves. Aim it, and choose what the tank is filled with. Water’s index is 1.33.',
  verb: 'Shine',
  overlayLabel: 'Ray arrows',
  controls: {
    angle: { label: 'Laser angle', symbol: 'θ₁', unit: '°', min: 0, max: 80, step: 1, start: 20 },
    index: { label: 'Liquid’s index', symbol: 'n', unit: '', min: 1, max: 1.8, step: 0.01, start: 1.33 },
  },
  goals: [
    { id: 'red', text: 'Hit the red target in the air' },
    { id: 'trap', text: 'Trap all the light, at the smallest angle that can' },
    { id: 'green', text: 'Hit the green target with all the light' },
  ],
  steps: {
    default: [
      {
        title: 'Light bends at the surface',
        text: 'Angles are measured from the line that stands straight up from the surface, called the normal. In the liquid the beam is close to that line. In the air it’s farther away.',
        view: 'spot',
        values: SHOW,
        at: 1,
        ask: {
          question: 'Light speeds up as it leaves the liquid. Which way does it bend?',
          choices: ['Away from the normal', 'Toward the normal', 'It goes straight on'],
          right: 0,
          because: 'The edge of the beam that gets out first runs ahead, and that swings the whole beam away from the normal.',
        },
      },
      {
        title: 'The rule for how much',
        text: 'The index says how many times slower light is in the liquid than in empty space. Index times sine is the same on both sides. For air, *n* is 1.',
        sheet: ['snell'],
        math: 'n sin θ_1 = sin θ_2',
        view: 'whole',
        values: SHOW,
        at: 1,
      },
      {
        title: 'The last angle that gets out',
        text: 'Aim lower and the beam in the air drops toward the surface, until it skims along it at 90°. That happens at the critical angle. For water it’s just under 49°.',
        math: ['n_1 sin θ_c = n_2 sin 90°', 'sin θ_c = n_2/n_1'],
        view: 'spot',
        values: { angle: 48, index: 1.33 },
        at: 1,
      },
      {
        title: 'Past it, nothing gets out',
        text: 'One more degree and the rule would need a sine bigger than 1, which doesn’t exist. All the light bounces back, brighter than off any mirror.',
        math: 'n sin θ_1 > 1',
        view: 'whole',
        values: { angle: 49, index: 1.33 },
        at: 1,
      },
      {
        title: 'Slower light is easier to trap',
        text: 'A bigger index means a smaller critical angle. At 45°, water leaks but glass, at 1.5, traps everything. That’s how light stays inside an optical fiber.',
        sheet: ['index'],
        math: 'sin θ_c = 1/1.5  "so"  θ_c = 42°',
        view: 'whole',
        values: { angle: 45, index: 1.5 },
        at: 1,
        scrub: 'Move the light',
      },
    ],
  },
  plan({ angle, index }) {
    const out = leaves(angle, index);
    const trapped = out === undefined;
    const red = !trapped && near(out, RED.angle, 1.2);
    const green = trapped && near(angle, GREEN_AT.angle, 1);
    const first = trapped && leaves(angle - 1, index) !== undefined;
    const off = trapped ? 0 : Math.abs(out - RED.angle);
    return {
      time: 1.8,
      at: (t) => ({ gone: Math.min(1, t / 1.1) }),
      sounds: [{ at: 0, play: 'click' }, { at: 0.05, play: 'tone', pitch: 520, loud: 0.25, last: 0.55 }, ...(red || green ? [{ at: 1.1, play: 'ping' as const }] : [])],
      result: {
        headline: green ? 'All of it on the green target' : trapped ? (first ? 'All trapped, only just' : 'All trapped') : red ? 'On the red target' : `It came out at ${out.toFixed(0)}°, ${off.toFixed(0)}° too ${out > RED.angle ? 'flat' : 'steep'} for red`,
        met: met({ red, trap: first, green }),
      },
    };
  },
  rig(stage) {
    table(stage, -1.5, 6.9, { light: -1, height: 3.3 });
    const [left, right, foot] = [-0.3, 5.3, 0.1];
    const wide = right - left;
    const liquid = glass('#7fd0f5', 0.4);
    const walls = [
      clear(block(wide + 0.12, 2.75, 0.05, glass('#ffffff', 0.16), (left + right) / 2, 1.45, 0.72)),
      clear(block(0.06, 2.75, 1.44, glass('#ffffff', 0.4), left - 0.03, 1.45)), clear(block(0.06, 2.75, 1.44, glass('#ffffff', 0.4), right + 0.03, 1.45)),
    ];
    const body = clear(prop(new THREE.BoxGeometry(wide, SPOT.y - foot, 1.36), liquid, (left + right) / 2, (SPOT.y + foot) / 2));
    const skin = clear(prop(new THREE.BoxGeometry(wide, 0.02, 1.36), glass('#e6f8ff', 0.7), (left + right) / 2, SPOT.y));
    // Pointing along +y, so it can be turned to face the spot.
    const laser = new THREE.Group();
    laser.add(prop(new THREE.CylinderGeometry(0.13, 0.13, 0.55, 36), paint(INK), 0, -0.2), prop(new THREE.CylinderGeometry(0.08, 0.12, 0.12, 36), metal(BRASS), 0, 0.12), prop(new THREE.TorusGeometry(0.135, 0.02, 12, 40).rotateX(Math.PI / 2), metal(BRASS), 0, -0.38));
    const beams = [0.036, 0.036, 0.036].map((radius) => new Trace(radius, flat('#ff1f45', 0.98)));
    const arcs = [0, 1].map(() => new Trace(0.016, flat(INK)));
    const upright = [[SPOT.y - 1.5, SPOT.y], [SPOT.y, SPOT.y + 1.9]].flatMap(([a, b]) => Array.from({ length: 8 }, (_, i) => {
      const y = a! + ((i + 0.5) / 8) * (b! - a!);
      return clear(prop(new THREE.BoxGeometry(0.022, 0.1, 0.022), flat(INK), SPOT.x, y));
    }));
    const degrees = [0, 1].map(() => new Tag(0.3, { wide: 2.4 }));
    const place = ({ angle, away }: typeof RED, up: 1 | -1) => ({ x: SPOT.x + away * Math.sin(rad(angle)), y: SPOT.y + up * away * Math.cos(rad(angle)) });
    const target = (at: { x: number; y: number }, color: string, turn: number) => {
      const glow = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0, roughness: 0.4 });
      const group = new THREE.Group();
      group.add(prop(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 48), glow), prop(new THREE.CylinderGeometry(0.19, 0.19, 0.1, 40), paint(CHALK)), prop(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 32), glow));
      group.position.set(at.x, at.y, 0);
      group.rotation.z = turn;
      stage.props.add(group);
      return glow;
    };
    const [redAt, greenAt] = [place(RED, 1), place(GREEN_AT, -1)];
    const lights = [target(redAt, TOMATO, -rad(RED.angle)), target(greenAt, GREEN, rad(GREEN_AT.angle - 180))];
    stage.props.add(
      block(wide + 0.3, 0.12, 1.6, paint(INK), (left + right) / 2, 0.04), body, skin, ...walls, laser, ...beams.map((one) => one.mesh), ...arcs.map((one) => one.mesh), ...upright, ...degrees.map((one) => one.mesh),
      post(redAt.x + 0.05, -0.85, 0, redAt.y, 0.035, metal(BRASS)), block(0.06, 0.06, 0.85, metal(BRASS), redAt.x + 0.05, redAt.y, -0.45),
    );
    const from = (angle: number, long: number) => ({ x: SPOT.x - long * Math.sin(rad(angle)), y: SPOT.y - long * Math.cos(rad(angle)) });
    const rays = ({ angle, index }: typeof SHOW) => {
      const [out, back] = [leaves(angle, index), bounced(angle, index)];
      const start = from(angle, 1.15);
      const [s, c] = [Math.sin(rad(angle)), Math.cos(rad(angle))];
      return [
        arrow('ray', start.x, start.y, 0.75 * s, 0.75 * c, 'in'),
        ...(out === undefined ? [] : [arrow('ray', SPOT.x, SPOT.y, 1.15 * Math.sin(rad(out)), 1.15 * Math.cos(rad(out)), 'out')]),
        ...(back > 0.05 ? [arrow('ray', SPOT.x, SPOT.y, 0.95 * s, -0.95 * c, 'back')] : []),
      ];
    };
    const all = { left: -1.2, right: 6.6, bottom: -0.65, top: 4.45 };
    return {
      bounds: all,
      drag: ({ x, y }) => ({ angle: deg(Math.atan2(SPOT.x - x, Math.max(0.01, SPOT.y - y))) }),
      draw({ gone }, { angle, index }) {
        const [out, back] = [leaves(angle, index), bounced(angle, index)];
        liquid.color.set('#a9e4f7').lerp(new THREE.Color('#3a74d6'), (index - 1) / 0.8);
        liquid.opacity = 0.18 + (index - 1) * 0.42;
        const start = from(angle, ARM);
        laser.position.set(start.x, start.y, 0);
        laser.rotation.z = -rad(angle);
        const along = (degreesUp: number, long: number, up: 1 | -1) => v(SPOT.x + long * Math.sin(rad(degreesUp)), SPOT.y + up * long * Math.cos(rad(degreesUp)));
        const spot = v(SPOT.x, SPOT.y);
        const mouth = from(angle, ARM - 0.18);
        beams[0]!.draw([v(mouth.x, mouth.y), spot], Math.min(1, gone * 2));
        const after = Math.max(0, gone * 2 - 1);
        const hitsRed = out !== undefined && Math.abs(out - RED.angle) <= 1.2;
        const hitsGreen = Math.abs(angle - GREEN_AT.angle) <= 1;
        beams[1]!.draw(out === undefined ? [] : [spot, along(out, hitsRed ? RED.away : Math.min(3.1, 2.3 / Math.max(0.05, Math.cos(rad(out)))), 1)], after);
        // Under the surface it runs until it meets the wall or the floor of the tank.
        const reach = Math.min((SPOT.y - foot) / Math.max(0.01, Math.cos(rad(angle))), (right - SPOT.x) / Math.max(0.01, Math.sin(rad(angle))));
        beams[2]!.draw([spot, along(angle, hitsGreen ? GREEN_AT.away : reach, -1)], after);
        (beams[1]!.mesh.material as THREE.MeshBasicMaterial).opacity = 0.35 + 0.63 * (1 - back);
        (beams[2]!.mesh.material as THREE.MeshBasicMaterial).opacity = back === 1 ? 0.98 : 0.1 + back * 0.8;
        lights[0]!.emissiveIntensity = hitsRed && gone >= 1 ? 1.1 : 0;
        lights[1]!.emissiveIntensity = hitsGreen && gone >= 1 ? back * 1.1 : 0;
        const arc = (to: number, up: 1 | -1) => (to < 3 ? [] : Array.from({ length: 25 }, (_, i) => { const a = rad((to * i) / 24); return v(SPOT.x + up * 0.62 * Math.sin(a), SPOT.y + up * 0.62 * Math.cos(a)); }));
        arcs[0]!.draw(arc(angle, -1));
        arcs[1]!.draw(arc(out ?? 0, 1), after);
        const half = rad(Math.max(14, angle / 2));
        degrees[0]!.text = `${angle.toFixed(0)}°`;
        degrees[0]!.at(SPOT.x - 0.98 * Math.sin(half), SPOT.y - 0.98 * Math.cos(half), 0.1);
        degrees[1]!.mesh.visible = out !== undefined && after > 0.5;
        degrees[1]!.text = `${(out ?? 0).toFixed(0)}°`;
        const up = rad(Math.max(16, (out ?? 0) / 2));
        degrees[1]!.at(SPOT.x + 1 * Math.sin(up), SPOT.y + 1 * Math.cos(up), 0.1);
      },
      readouts: (_, { angle, index }) => {
        const out = leaves(angle, index);
        const back = bounced(angle, index);
        return [
          { label: 'Leaves at', value: out === undefined ? 'can’t get out' : `${out.toFixed(1)}°`, amount: (out ?? 90) / 90 },
          { label: 'Bounces back', value: `${(back * 100).toFixed(0)}%`, amount: back },
        ];
      },
      forces: (_, values) => rays(values),
      views: {
        spot: (_, values) => ({ focus: around(SPOT.x + 0.2, SPOT.y, 2.7), forces: rays(values) }),
        whole: (_, values) => ({ focus: { ...all, bottom: 0, center: true }, forces: rays(values) }),
      },
    };
  },
});
