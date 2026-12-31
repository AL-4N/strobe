import { G } from '../physics/constants.ts';
import { Beads, block, clear, disc, glass, table, TOMATO, Trace, v } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, ruler, turned } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

/** Scene metres per metre. */
const SCALE = 1.9;
const CATCH = 0.06;
const SHOW = { hole: 1, water: 2, dish: 2 };

export const jetSpeed = (above: number) => Math.sqrt(2 * G * Math.max(0, above));
export const reach = (hole: number, water: number) => 2 * Math.sqrt(hole * Math.max(0, water - hole));

export default defineLevel({
  id: 'which-hole-wins',
  title: 'Which hole wins',
  brief: 'Drill one hole in the tank and the water shoots out sideways. Land the jet in the dish.',
  verb: 'Open the hole',
  overlayLabel: 'Motion arrows',
  controls: {
    hole: { label: 'Hole height', symbol: 'y', unit: 'm', min: 0.05, max: 1.95, step: 0.05, start: 0.3 },
    water: { label: 'Water level', symbol: 'H', unit: 'm', min: 1, max: 2, step: 0.1, start: 1.6 },
    dish: { label: 'Dish distance', symbol: 'R', unit: 'm', min: 0.3, max: 2, step: 0.05, start: 1.8 },
  },
  goals: [
    { id: 'hit', text: 'Land the jet in the dish' },
    { id: 'high', text: 'Do it from the top quarter of the water' },
    { id: 'far', text: 'Hit the dish as far away as any hole could' },
  ],
  steps: {
    default: [
      {
        title: 'Depth makes pressure',
        text: 'The water above the hole presses on the water at the hole. The deeper the hole, the harder the push.',
        sheet: ['depth'],
        math: 'P = P_0 + ρg(H - y)',
        view: 'hole',
        values: SHOW,
        at: 1,
        ask: {
          question: 'Three holes: near the top, in the middle, near the bottom. Which jet lands farthest?',
          choices: ['Top', 'Middle', 'Bottom'],
          right: 1,
          because: 'The top jet comes out slowly. The bottom one is fast but hits the table almost at once.',
        },
      },
      {
        title: 'As fast as if it had fallen',
        text: 'Water leaves the hole at the same speed as a stone dropped from the surface to the hole. Pressure does the same job as falling.',
        sheet: ['bernoulli'],
        math: ['ρg(H - y) = 1/2 ρv^2', 'v = sqrt{2g(H - y)}'],
        view: 'hole',
        values: SHOW,
        at: 1,
      },
      {
        title: 'Then it’s just a projectile',
        text: 'Outside, gravity is the only force. A higher hole gives the water more time in the air.',
        sheet: ['position'],
        math: ['y = 1/2 gt^2', 't = sqrt{{2y}/g}'],
        view: 'drop',
        values: SHOW,
        at: 0.2,
        scrub: 'Follow a drop',
      },
      {
        title: 'The best of both',
        text: 'Multiply speed by time and *g* drops out. The product is biggest when the hole is halfway up. Then the jet lands as far away as the water is deep.',
        math: 'R = vt = 2 sqrt{y(H - y)}',
        view: 'all',
        values: SHOW,
        at: 1,
      },
      {
        title: 'Twins',
        text: 'A hole 0.4 m from the top and a hole 0.4 m from the bottom land in the same place. One has speed, the other has time.',
        math: '2 sqrt{(1.6)(0.4)} = 2 sqrt{(0.4)(1.6)}',
        view: 'all',
        values: { hole: 1.6, water: 2, dish: 1.6 },
        at: 1,
      },
    ],
  },
  plan({ hole, water, dish }) {
    const dry = hole >= water - 1e-6;
    const lands = reach(hole, water);
    const hit = !dry && near(lands, dish, CATCH);
    const fall = Math.sqrt((2 * hole) / G);
    return {
      time: dry ? 0.8 : fall + 1.4,
      at: (t) => ({ t, drop: dry ? 0 : Math.min(1, t / fall), dry }),
      sounds: dry ? [{ at: 0, play: 'click' }] : [{ at: 0, play: 'pour', last: fall + 1.4 }, { at: fall, play: 'splash', loud: hit ? 0.5 : 0.8 }],
      result: {
        headline: dry ? 'The hole is above the water' : hit ? `In the dish, ${lands.toFixed(2)} m out` : `Landed ${Math.abs(lands - dish).toFixed(2)} m too ${lands > dish ? 'far' : 'short'}`,
        met: met({ hit, high: hit && hole >= 0.75 * water - 1e-6, far: hit && near(dish, water, 0.03) }),
      },
    };
  },
  rig(stage) {
    table(stage, -2.2, 4.7, { light: 4.1, height: 3.1 });
    const wide = 1.3;
    const left = -wide;
    const tank = [left, 0].map((x) => clear(block(0.05, 4.1, 1.2, glass('#dff1ff', 0.3), x, 2.05)));
    const water = clear(block(wide - 0.05, 1, 1.12, glass('#2f86c9', 0.55), left / 2));
    const corners = [left, 0].flatMap((x) => [-0.6, 0.6].map((z) => block(0.06, 4.1, 0.06, paint(INK), x, 2.05, z)));
    const rims = [0.04, 4.1].flatMap((y) => [-0.6, 0.6].map((z) => block(wide + 0.06, 0.07, 0.07, paint(INK), left / 2, y, z)));
    const spout = turned([[0.05, 0], [0.09, 0], [0.09, 0.14], [0.05, 0.14]], metal(BRASS));
    spout.rotation.z = -Math.PI / 2;
    const jet = new Trace(0.045, glass('#3f97d8', 0.85));
    const splash = new Beads(14, 0.035, glass('#3f97d8', 0.8));
    const dish = turned([[0, 0.03], [0.17, 0.03], [0.22, 0.16], [0.25, 0.16], [0.2, 0], [0, 0]], paint(TOMATO));
    const pool = disc(0.17, 0.02, paint('#3f97d8', 0.1), 0, 0.09);
    const scale = ruler(2);
    scale.scale.setScalar(SCALE);
    scale.position.set(left - 0.5, 0.02, 0);
    stage.props.add(water, ...tank, ...corners, ...rims, spout, jet.mesh, splash.mesh, dish, pool, scale, block(4.3, 0.02, 0.5, paint(CHALK, 0.8), 2.25, 0.01), ...Array.from({ length: 21 }, (_, i) => block(0.02, 0.012, i % 5 ? 0.16 : 0.36, paint(INK), (i / 10) * SCALE + 0.1, 0.024, 0)));
    const start = 0.1;
    const drop = (hole: number, level: number, part: number) => {
      const t = part * Math.sqrt((2 * hole) / G);
      const speed = jetSpeed(level - hole);
      return { x: start + speed * t * SCALE, y: Math.max(0.03, (hole - 0.5 * G * t * t) * SCALE), vx: speed, vy: -G * t };
    };
    const motion = (part: number, { hole, water }: typeof SHOW, gravity = false) => {
      const { x, y, vx, vy } = drop(hole, water, part);
      return [arrow('velocity', x, y, vx * 0.16, vy * 0.16), ...(gravity ? [arrow('gravity', x, y, 0, -0.5)] : [])];
    };
    return {
      bounds: { left: -2.1, right: 4.5, bottom: -0.7, top: 4.3 },
      draw({ t, drop: part, dry }, values) {
        const { hole, water: level, dish: far } = values;
        water.scale.y = level * SCALE;
        water.position.y = (level * SCALE) / 2;
        spout.position.set(-0.02, hole * SCALE, 0);
        dish.position.x = pool.position.x = start + far * SCALE;
        const lands = drop(hole, level, 1);
        const full = part >= 1 && !dry;
        pool.visible = full && near(reach(hole, level), far, CATCH);
        jet.draw(Array.from({ length: 41 }, (_, i) => { const at = drop(hole, level, i / 40); return v(at.x, at.y); }), dry || t <= 0 ? 0 : part);
        for (let i = 0; i < 14; i++) {
          const life = (t * 1.6 + i * 0.618) % 1;
          const turn = i * 2.4;
          if (full) splash.put(i, lands.x + Math.cos(turn) * life * 0.35, 0.06 + life * (1 - life) * (0.8 + (i % 3) * 0.3), Math.sin(turn) * life * 0.35, 1 - life);
          else splash.put(i);
        }
      },
      readouts: (_, { hole, water }) => [
        { label: 'Jet speed', value: `${jetSpeed(water - hole).toFixed(1)} m/s`, amount: jetSpeed(water - hole) / 6.3 },
        { label: 'Time in the air', value: `${Math.sqrt((2 * hole) / G).toFixed(2)} s`, amount: Math.sqrt((2 * hole) / G) / 0.65 },
      ],
      forces: ({ drop: part, dry }, values) => (dry ? [] : motion(Math.min(part, 1), values)),
      drag: ({ x, y }) => (x < 0.6 ? { hole: y / SCALE } : { dish: (x - start) / SCALE }),
      views: {
        hole: (_, { hole, water }) => {
          const y = hole * SCALE;
          const push = (water - hole) * 0.7;
          return {
            focus: around(0, y + 0.3, 2.8),
            forces: [arrow('pressure', -push - 0.06, y, push, 0, 'P'), arrow('velocity', start + 0.05, y, jetSpeed(water - hole) * 0.2, 0), arrow('length', -0.9, y, 0, (water - hole) * SCALE, 'h')],
          };
        },
        drop: ({ drop: part }, values) => {
          const { x, y } = drop(values.hole, values.water, part);
          return { focus: around(x + 0.2, Math.max(0.8, y), 2.4), forces: motion(part, values, true) };
        },
        all: (_, { hole, water }) => ({ focus: { left: -2, right: 4.5, bottom: -0.5, top: 4.2, center: true }, forces: [arrow('length', start, 0.32, reach(hole, water) * SCALE, 0, 'R')] }),
      },
    };
  },
});
