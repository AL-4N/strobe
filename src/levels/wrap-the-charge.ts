import * as THREE from 'three';
import { ForceLayer } from '../stage/arrows.ts';
import { ball, block, clear, disc, glass, table, TOMATO } from '../stage/parts.ts';
import { BRASS, INK, metal, paint, post, prop } from '../stage/props.ts';
import { arrow, type Force } from './forces.ts';
import { around, defineLevel, met } from './kit.ts';

const CHARGES = ['Ball', 'Line', 'Sheet'];
const SURFACES = ['Sphere', 'Cylinder', 'Box'];
const Y = 2.15;
/** Half the length of a cylinder or box, against its radius. */
const STRETCH = 1.35;
const SHOW = { charge: 0, surface: 0, size: 1 };

/** Field at a point, in scene units, for a point, a long line along x and a wide sheet across x. */
function fieldAt(charge: number, x: number, y: number): [number, number] {
  if (charge === 0) {
    const r = Math.hypot(x, y);
    return [(0.62 * x) / r ** 3, (0.62 * y) / r ** 3];
  }
  if (charge === 1) return [0, 0.62 / y];
  return [Math.sign(x) * 0.62, 0];
}

/** Points around the surface's outline, with the way out at each one. */
function outline(surface: number, size: number) {
  if (surface === 0) return Array.from({ length: 12 }, (_, i) => { const a = ((i + 0.5) / 12) * Math.PI * 2; return { x: size * Math.cos(a), y: size * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a) }; });
  const long = surface === 1 ? size * STRETCH : size;
  const across = [-0.75, -0.25, 0.25, 0.75];
  return [
    ...across.flatMap((s) => [1, -1].map((side) => ({ x: s * long, y: side * size, nx: 0, ny: side }))),
    ...[-0.6, 0.02, 0.6].flatMap((s) => [1, -1].map((side) => ({ x: side * long, y: s * size, nx: side, ny: 0 }))),
  ];
}

export default defineLevel({
  id: 'wrap-the-charge',
  title: 'Wrap the charge',
  brief: 'Gauss’s law works for any closed surface, but only the right one makes it easy. Find the match for each charge.',
  verb: 'Measure',
  overlayLabel: 'Ways out',
  controls: {
    charge: { label: 'Charge', symbol: '', unit: '', min: 0, max: 2, step: 1, start: 0, names: CHARGES },
    surface: { label: 'Surface', symbol: '', unit: '', min: 0, max: 2, step: 1, start: 2, names: SURFACES },
    size: { label: 'Surface radius', symbol: 'r', unit: 'm', min: 0.6, max: 1.6, step: 0.1, start: 1 },
  },
  goals: [
    { id: 'ball', text: 'Wrap the ball so the field is the same all over' },
    { id: 'line', text: 'Wrap the long line so the ends don’t count' },
    { id: 'sheet', text: 'Wrap the sheet so only two faces count' },
  ],
  steps: {
    default: [
      {
        title: 'Count the field coming out',
        text: 'Flux is how much field passes out through a surface. Gauss’s law says the total depends only on the charge inside.',
        sheet: ['flux', 'gauss'],
        math: 'Φ_E = Q/ε_0',
        view: 'whole',
        values: SHOW,
        at: 1,
        ask: {
          question: 'You blow the sphere up to twice the radius. What happens to the total flux through it?',
          choices: ['It drops to a quarter', 'It stays the same', 'It grows four times'],
          right: 1,
          because: 'The field drops to a quarter, but the area grows four times. The charge inside hasn’t changed.',
        },
      },
      {
        title: 'A ball wants a sphere',
        text: 'Every point on the sphere is equally far from the charge, so the field is equally strong and heads straight out. The integral turns into plain multiplying.',
        math: ['E (4πr^2) = Q/ε_0', 'E = Q/{4πε_0 r^2}'],
        view: 'spot',
        values: SHOW,
        at: 1,
      },
      {
        title: 'A line wants a cylinder',
        text: 'The field points straight away from the line. It runs along the flat ends without going through them, so only the curved side counts.',
        math: ['E (2πrL) = {λL}/ε_0', 'E = λ/{2πε_0 r}'],
        view: 'whole',
        values: { charge: 1, surface: 1, size: 1 },
        at: 1,
      },
      {
        title: 'A sheet wants a box',
        text: 'The field heads straight out on both sides. It passes through two faces and slides along the other four. The size of the box cancels, so the field doesn’t fade with distance.',
        math: ['2EA = {σA}/ε_0', 'E = σ/{2ε_0}'],
        view: 'whole',
        values: { charge: 2, surface: 2, size: 1 },
        at: 1,
      },
      {
        title: 'The wrong wrapping isn’t false',
        text: 'Put a box around a ball and the total flux is still *Q/ε₀*. But the field is strong at the middle of a face and weak near the corners, so you’d have to integrate to use it.',
        math: '∮ E · dA = Q/ε_0 ≠ EA',
        view: 'whole',
        values: { charge: 0, surface: 2, size: 1 },
        at: 1,
      },
    ],
  },
  plan({ charge, surface }) {
    const fits = charge === surface;
    const reason = charge === 0 ? 'the field varies across it' : charge === 1 ? (surface === 0 ? 'the field varies across it' : 'its flat sides aren’t all the same distance away') : surface === 0 ? 'the field meets it at every angle' : 'its curved side cuts the field for nothing';
    return {
      time: 1.8,
      at: (t) => ({ grow: THREE.MathUtils.smoothstep(t, 0, 1.4) }),
      sounds: [{ at: 0, play: 'whoosh', last: 1.4, loud: 0.6 }, { at: 1.4, play: 'ping', loud: fits ? 0.6 : 0 }],
      result: {
        headline: fits ? ['The same field all over the sphere', 'Even around the side, nothing through the ends', 'Two faces do all the work'][charge]! : `True, but hard work: ${reason}`,
        met: met({ ball: fits && charge === 0, line: fits && charge === 1, sheet: fits && charge === 2 }),
      },
    };
  },
  rig(stage) {
    table(stage, -4, 4, { light: 3.6, height: 3.6 });
    const red = paint(TOMATO);
    const charges = [
      new THREE.Group().add(ball(0.3, red, 0, Y), post(0, 0, 0, Y, 0.035, metal(BRASS)), disc(0.32, 0.07, paint(INK), 0, 0.035)),
      new THREE.Group().add(prop(new THREE.CylinderGeometry(0.07, 0.07, 7, 32).rotateZ(Math.PI / 2), red, 0, Y), ...[-3.35, 3.35].flatMap((x) => [post(x, 0, 0, Y, 0.04, metal(BRASS)), disc(0.28, 0.07, paint(INK), x, 0.035)])),
      new THREE.Group().add(block(0.09, 3.9, 1.7, red, 0, 2.1)),
    ];
    const skin = () => glass('#fffbe0', 0.3);
    const surfaces = [
      clear(prop(new THREE.SphereGeometry(1, 64, 40), skin(), 0, Y)),
      clear(prop(new THREE.CylinderGeometry(1, 1, 2 * STRETCH, 64).rotateZ(Math.PI / 2), skin(), 0, Y)),
      clear(prop(new THREE.BoxGeometry(2, 2, 1.6), skin(), 0, Y)),
    ];
    const ink = paint(INK);
    const bar = (size: [number, number, number], at: [number, number, number]) => prop(new THREE.BoxGeometry(...size), ink, ...at);
    const edges = [
      new THREE.Group().add(prop(new THREE.TorusGeometry(1, 0.014, 10, 96), paint(INK), 0, 0)),
      new THREE.Group().add(...[-STRETCH, STRETCH].map((x) => prop(new THREE.TorusGeometry(1, 0.014, 10, 80).rotateY(Math.PI / 2), paint(INK), x, 0))),
      new THREE.Group().add(...[-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [bar([2, 0.022, 0.022], [0, a, b * 0.8]), bar([0.022, 2, 0.022], [a, 0, b * 0.8]), bar([0.022, 0.022, 1.6], [a, b, 0])]))),
    ];
    for (const one of edges) one.position.y = Y;
    // The field is what the run measures, so its arrows belong to the scene.
    const layer = new ForceLayer(stage.props, 10);
    stage.props.add(...charges, ...surfaces, ...edges);
    const field = (grow: number, { charge, surface, size }: typeof SHOW): Force[] =>
      grow < 0.02 ? [] : outline(surface, size).map(({ x, y }) => {
        const [ex, ey] = fieldAt(charge, x, y);
        const long = Math.hypot(ex, ey);
        const cap = Math.min(1.1, long) / long;
        return arrow('field', x, Y + y, ex * cap * grow, ey * cap * grow, '');
      });
    const out = ({ surface, size }: typeof SHOW) => outline(surface, size).map(({ x, y, nx, ny }) => arrow('normal', x, Y + y, nx * 0.42, ny * 0.42, ''));
    const all = { left: -3.8, right: 3.8, bottom: -0.65, top: 4.5 };
    return {
      bounds: all,
      draw({ grow }, values) {
        const { charge, surface, size } = values;
        charges.forEach((one, i) => (one.visible = i === charge));
        surfaces.forEach((one, i) => {
          one.visible = edges[i]!.visible = i === surface;
          one.scale.set(size, size, i === 2 ? 1 : size);
          edges[i]!.scale.set(size, size, i === 2 ? 1 : size);
        });
        layer.draw(field(grow, values), 0.032);
      },
      readouts: (_, { charge, surface, size }) => {
        const [x, y] = charge === 2 ? [size, 0.01] : [0, size];
        const near = Math.hypot(...fieldAt(charge, x, y));
        return [
          { label: 'Field there', value: `${(near * 100).toFixed(0)} N/C`, amount: near / 1.8 },
          { label: 'Flux', value: charge === 0 ? 'Q/ε₀' : charge === 1 ? 'λL/ε₀' : surface === 0 ? 'σπr²/ε₀' : 'σA/ε₀', amount: 1 },
        ];
      },
      forces: (_, values) => out(values),
      views: {
        whole: ({ grow }, values) => ({ focus: { ...all, bottom: 0, center: true }, forces: grow > 0.9 ? [{ ...field(1, values)[values.surface ? 2 : 1]!, label: 'E' }] : [] }),
        spot: ({ grow }, values) => {
          const { x, y } = outline(values.surface, values.size)[1]!;
          return { focus: around(x, Y + y, 2.3), forces: grow > 0.9 ? [{ ...field(1, values)[1]!, label: 'E' }, arrow('length', 0, Y, x, y, 'r')] : [] };
        },
      },
    };
  },
});
