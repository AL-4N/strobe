import * as THREE from 'three';
import { ForceLayer } from '../stage/arrows.ts';
import { Beads, Board, clear, COBALT, disc, glass, sample, table, Tag, TOMATO } from '../stage/parts.ts';
import { BRASS, INK, metal, paint, post, prop } from '../stage/props.ts';
import { arrow, type Force } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

const K = 8.99e9;
/** The ball's radius in centimetres. */
const BALL = 10;
const SCALE = 0.083;
const MIDDLE = { x: -2, y: 2.3 };
const KINDS = ['Plastic', 'Metal'];
const CHARGES = 90;
const SHOW = { kind: 0, charge: 6, r: 5 };

/** Field strength in N/C, `r` centimetres from the center of a ball holding `charge` nanocoulombs. */
export function fieldAt(kind: number, charge: number, r: number) {
  const q = charge * 1e-9;
  if (r >= BALL) return (K * q) / (r / 100) ** 2;
  return kind ? 0 : (K * q * (r / 100)) / (BALL / 100) ** 3;
}

export default defineLevel({
  id: 'inside-the-ball',
  title: 'Inside the ball',
  brief: 'This ball is 10 cm in radius. Plastic holds its charge all the way through. Metal can’t. Grow the yellow surface and read the field on it.',
  verb: 'Measure',
  overlayLabel: 'Radius',
  controls: {
    kind: { label: 'Ball', symbol: '', unit: '', min: 0, max: 1, step: 1, start: 0, names: KINDS },
    charge: { label: 'Charge', symbol: 'Q', unit: 'nC', min: 1, max: 10, step: 0.5, start: 4 },
    r: { label: 'Radius', symbol: 'r', unit: 'cm', min: 1, max: 25, step: 0.5, start: 18 },
  },
  goals: [
    { id: 'peak', text: 'Find where the field is strongest' },
    { id: 'half', text: 'Find half that field, inside the ball' },
    { id: 'none', text: 'Find no field at all, 5 cm or more from the center' },
  ],
  steps: {
    default: [
      {
        title: 'Only what’s inside counts',
        text: 'Gauss’s law ties the flux through a closed surface to the charge inside it. The pale charges are outside the yellow surface, and their pushes on it cancel out exactly.',
        sheet: ['gauss'],
        view: 'ball',
        values: SHOW,
        at: 1,
        ask: {
          question: 'You’re halfway to the center of the plastic ball. How strong is the field, compared with the surface?',
          choices: ['Half as strong', 'Twice as strong', 'The same'],
          right: 0,
          because: 'You’re closer to the middle, but only an eighth of the charge is still beneath you.',
        },
      },
      {
        title: 'Pick a surface that makes it easy',
        text: 'On a sphere around the center, the field has the same size everywhere and points straight out. So the integral is just field times area.',
        math: 'E · 4πr^2 = {Q_"in"}/ε_0',
        view: 'ball',
        values: { ...SHOW, r: 14 },
        at: 1,
      },
      {
        title: 'Inside the plastic',
        text: 'The charge inside grows with volume, as *r*³. The area only grows as *r*². So the field climbs in a straight line from zero at the center.',
        sheet: ['chargeDensity'],
        math: ['Q_"in" = Q r^3/R^3', 'E = {Q r}/{4πε_0 R^3}'],
        view: 'graph',
        values: { ...SHOW, r: 10 },
        at: 0.4,
        scrub: 'Grow the surface',
      },
      {
        title: 'Outside',
        text: 'Once all the charge is inside, making the surface bigger only spreads the same flux thinner. From out here the ball looks just like a point charge.',
        math: 'E = Q/{4πε_0 r^2}',
        view: 'graph',
        values: { ...SHOW, r: 25 },
        at: 0.8,
        scrub: 'Grow the surface',
      },
      {
        title: 'Metal pushes it all to the skin',
        text: 'Charge in metal can move. If there were any field inside, it would keep moving until the field was gone. It ends up on the surface, with nothing at all inside.',
        math: 'Q_"in" = 0  "so"  E = 0',
        view: 'ball',
        values: { kind: 1, charge: 6, r: 7 },
        at: 1,
      },
    ],
  },
  plan({ kind, charge, r }) {
    const field = fieldAt(kind, charge, r);
    const inside = r < BALL;
    return {
      time: 1.8,
      at: (t) => ({ r: r * THREE.MathUtils.smoothstep(t, 0, 1.5) }),
      sounds: [{ at: 0, play: 'whoosh', last: 1.5, loud: 0.6 }, { at: 1.5, play: 'ping', loud: field ? 0.6 : 0, pitch: 440 + field / 10 }],
      result: {
        headline: field ? `The field there is ${(field / 1000).toFixed(2)} kN/C` : 'No field there at all',
        met: met({ peak: near(r, BALL, 0.01), half: !kind && inside && near(r, BALL / 2, 0.01), none: field === 0 && r >= 5 }),
      },
    };
  },
  rig(stage) {
    table(stage, -4.4, 6.4, { light: -4, height: 3.7 });
    const size = BALL * SCALE;
    const shell = clear(prop(new THREE.SphereGeometry(size, 64, 44), glass('#ffb3a3', 0.4), MIDDLE.x, MIDDLE.y));
    const skin = clear(prop(new THREE.SphereGeometry(1, 64, 44), glass('#ffe27a', 0.26), MIDDLE.x, MIDDLE.y));
    const edge = prop(new THREE.TorusGeometry(1, 0.012, 10, 110), paint(INK), MIDDLE.x, MIDDLE.y);
    const inner = new Beads(CHARGES, 0.05, paint(TOMATO));
    const outer = new Beads(CHARGES, 0.05, paint('#ffd9d0'));
    // Spread evenly through the ball: a spiral over the sphere, with depths that fill the volume.
    const spots = Array.from({ length: CHARGES }, (_, i) => {
      const y = 1 - (2 * (i + 0.5)) / CHARGES;
      const turn = i * 2.39996;
      const flatR = Math.sqrt(1 - y * y);
      return { x: Math.cos(turn) * flatR, y, z: Math.sin(turn) * flatR, deep: Math.cbrt(((i * 0.618034) % 1) * 0.96 + 0.02) };
    });
    const board = new Board({ at: [3.95, 2.5], size: [4.4, 3.2], x: { from: 0, to: 25, label: 'distance (cm)', every: 5 }, y: { from: 0, to: 10, label: 'field (kN/C)', every: 2 } });
    const name = new Tag(0.3, { wide: 4 }).at(MIDDLE.x, 0.16, 0.75);
    const layer = new ForceLayer(stage.props, 10);
    stage.props.add(
      shell, skin, edge, inner.mesh, outer.mesh, board.group, name.mesh,
      post(MIDDLE.x, -0.9, 0, MIDDLE.y, 0.05, metal(BRASS)), prop(new THREE.CylinderGeometry(0.03, 0.03, 0.9 - size + 0.1, 20).rotateX(Math.PI / 2), metal(BRASS), MIDDLE.x, MIDDLE.y, -0.45 - size / 2), disc(0.4, 0.08, paint(INK), MIDDLE.x, 0.04, -0.9),
    );
    const out = (r: number, { kind, charge }: typeof SHOW): Force[] => {
      const long = Math.min(1.25, fieldAt(kind, charge, r) / 5200);
      if (r < 0.4 || long < 0.03) return [];
      // A small surface has no room for all eight.
      const count = r < 5 ? 4 : 8;
      return Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2 + Math.PI / count;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        return arrow('field', MIDDLE.x + r * SCALE * c, MIDDLE.y + r * SCALE * s, long * c, long * s, '');
      });
    };
    const radius = (r: number) => (r < 0.6 ? [] : [arrow('length', MIDDLE.x, MIDDLE.y, r * SCALE, 0, 'r')]);
    const all = { left: -4.4, right: 6.35, bottom: -0.65, top: 4.45 };
    return {
      bounds: all,
      drag: ({ x, y }) => ({ r: Math.hypot(x - MIDDLE.x, y - MIDDLE.y) / SCALE }),
      draw({ r }, values) {
        const { kind, charge } = values;
        (shell.material as THREE.MeshPhysicalMaterial).color.set(kind ? '#aeb6c8' : '#ffb3a3');
        (shell.material as THREE.MeshPhysicalMaterial).opacity = kind ? 0.6 : 0.4;
        name.text = kind ? 'metal' : 'plastic';
        const count = Math.round((charge / 10) * CHARGES);
        spots.forEach(({ x, y, z, deep }, i) => {
          // Step through the list so any number of charges is spread over the whole ball.
          const on = (i * 37) % CHARGES < count;
          const d = kind ? 1 : deep;
          const at = [MIDDLE.x + x * d * size, MIDDLE.y + y * d * size, z * d * size] as const;
          const within = d * BALL <= r + 1e-6;
          inner.put(i, ...at, on && within ? 1 : 0);
          outer.put(i, ...at, on && !within ? 1 : 0);
        });
        skin.visible = edge.visible = r > 0.1;
        skin.scale.setScalar(Math.max(0.001, r * SCALE));
        edge.scale.setScalar(Math.max(0.001, r * SCALE));
        layer.draw(out(r, values));
        board.draw((plot) => {
          const curve = sample((x) => fieldAt(kind, charge, x) / 1000, 0, 25, 250);
          plot.curve([[BALL, 0], [BALL, 10]], '#a4a5bd', { width: 5, dash: true });
          plot.text('edge of ball', 14.6, 9.4, '#7d7e99');
          plot.curve(curve.filter(([x]) => x < BALL), '#c9cadb', { width: 6 });
          plot.curve(curve.filter(([x]) => x >= BALL), '#c9cadb', { width: 6 });
          for (const part of [curve.filter(([x]) => x < BALL && x <= r), curve.filter(([x]) => x >= BALL && x <= r)]) if (part.length > 1) plot.curve(part, COBALT);
          if (r > 0.1) plot.dot(r, fieldAt(kind, charge, r) / 1000);
        });
      },
      readouts: ({ r }, { kind, charge }) => {
        const share = r >= BALL ? 1 : kind ? 0 : (r / BALL) ** 3;
        const field = fieldAt(kind, charge, r);
        return [
          { label: 'Inside', value: `${(charge * share).toFixed(2)} nC`, amount: share },
          { label: 'Field', value: `${(field / 1000).toFixed(2)} kN/C`, amount: Math.min(1, field / 9000) },
        ];
      },
      forces: ({ r }) => radius(r),
      views: {
        ball: ({ r }, values) => ({ focus: around(MIDDLE.x, MIDDLE.y, 3.9, 1.2), forces: [...radius(r), ...out(r, values).slice(1, 2).map((one) => ({ ...one, label: 'E' }))] }),
        graph: () => ({ focus: board.frame, forces: [] }),
      },
    };
  },
});
