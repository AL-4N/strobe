import * as THREE from 'three';
import { block, clear, glass, table, Tag, TOMATO } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met } from './kit.ts';

const BOAT = 2;
const [LONG, DEEP] = [0.4, 0.15];
const WATER = [1000, 1025];
/** Scene metres per metre. */
const SCALE = 6;
const SURFACE = 1.95;
const SHOW = { cargo: 10, width: 0.35, water: 0 };

/** How deep a boat sits, in metres. */
export const draft = (mass: number, width: number, density: number) => mass / (density * width * LONG);
export const capacity = (width: number, density: number) => density * width * LONG * DEEP - BOAT;

export default defineLevel({
  id: 'barely-floating',
  title: 'Barely floating',
  brief: 'The boat weighs 2 kg empty. Load it as heavily as you dare, then lower it into the tank.',
  verb: 'Lower it in',
  overlayLabel: 'Force arrows',
  controls: {
    cargo: { label: 'Cargo', symbol: 'm', unit: 'kg', min: 0, max: 30, step: 0.1, start: 4 },
    width: { label: 'Boat width', symbol: 'w', unit: 'm', min: 0.2, max: 0.5, step: 0.01, start: 0.3 },
    water: { label: 'Water', symbol: '', unit: '', min: 0, max: 1, step: 1, start: 0, names: ['Fresh', 'Sea'] },
  },
  goals: [
    { id: 'carry', text: 'Carry 12 kg without sinking' },
    { id: 'brim', text: 'Load it to within 0.2 kg of sinking' },
    { id: 'sea', text: 'Do that again in sea water' },
  ],
  steps: {
    default: [
      {
        title: 'Two forces on the boat',
        text: 'Gravity pulls the boat and its cargo down. The water pushes up. While the boat floats at rest, the two are equal.',
        sheet: ['newton'],
        math: 'F_b - mg = 0',
        view: 'boat',
        values: SHOW,
        at: 1,
        ask: {
          question: 'You add 5 kg and the boat still floats. What happened to the push from the water?',
          choices: ['It stayed the same', 'It grew by 5 kg’s worth of weight', 'It shrank'],
          right: 1,
          because: 'The boat sinks a little deeper until the push matches the new weight.',
        },
      },
      {
        title: 'Where the push comes from',
        text: 'Water presses harder the deeper you go. The pushes on the sides cancel. The push on the bottom has nothing above to cancel it.',
        sheet: ['depth', 'pressure'],
        math: 'F_b = (ρgd) A',
        view: 'pressure',
        values: SHOW,
        at: 1,
      },
      {
        title: 'Deeper means a bigger push',
        text: 'Lower the boat and watch the upward arrow. It equals the weight of the water the hull has pushed aside.',
        sheet: ['buoyancy'],
        math: 'F_b = ρ(Ad)g',
        view: 'boat',
        values: SHOW,
        at: 0.25,
        scrub: 'Lower the boat',
      },
      {
        title: 'Out of hull',
        text: 'Once the rim reaches the surface, the hull can’t push any more water aside. That’s the most the water can hold up. One gram more and it goes under.',
        math: 'm_"max" = ρV_"hull"',
        view: 'pressure',
        values: { cargo: 19, width: 0.35, water: 0 },
        at: 1,
      },
      {
        title: 'Sea water pushes harder',
        text: 'Salt makes water about 2.5% denser, so each litre pushed aside weighs a bit more. The same boat carries a little extra.',
        sheet: ['density'],
        math: '{m_"sea"}/{m_"fresh"} = 1025/1000',
        view: 'boat',
        values: { cargo: 19.4, width: 0.35, water: 1 },
        at: 1,
      },
    ],
  },
  plan({ cargo, width, water }) {
    const density = WATER[water]!;
    const spare = capacity(width, density) - cargo;
    const floats = spare >= -1e-9;
    const deep = draft(BOAT + cargo, width, density);
    const brim = floats && spare <= 0.2 + 1e-9;
    const fill = 1.5;
    return {
      time: floats ? 2.6 : 3.4,
      at(t) {
        if (floats) return { deep: deep * (1 - (1 + 2.6 * t) * Math.exp(-2.6 * t)) * (t >= 2.6 ? 1 / (1 - 7.76 * Math.exp(-6.76)) : 1), drop: 0, tip: 0 };
        // Water pours in over the rim, then it slides down to the bottom of the tank.
        const down = Math.max(0, t - fill);
        const bottom = SURFACE / SCALE - 0.03;
        const total = t < fill ? DEEP * (1 - (1 - t / fill) ** 2) : Math.min(bottom, DEEP + 0.25 * down * down);
        return { deep: Math.min(DEEP, total), drop: total - Math.min(DEEP, total), tip: Math.sin(Math.min(1, down / 1.4) * Math.PI) * 0.22 };
      },
      sounds: floats ? [{ at: 0.2, play: 'splash', loud: 0.4 }] : [{ at: 0, play: 'pour', last: fill }, { at: fill, play: 'splash' }],
      result: {
        headline: floats ? (brim ? `Floating with ${Math.round(spare * 1000)} g to spare` : `Floating, with room for ${spare.toFixed(1)} kg more`) : `Sunk, ${(-spare).toFixed(1)} kg too heavy`,
        met: met({ carry: floats && cargo >= 12 - 1e-6, brim, sea: brim && water === 1 }),
      },
    };
  },
  rig(stage) {
    table(stage, -3, 4.4, { light: 3.7, height: 2.9, depth: 2.6 });
    const boat = new THREE.Group();
    const enamel = paint(TOMATO);
    const [floor, left, right, front, back] = [block(1, 0.08, 1.5, enamel), block(0.08, DEEP * SCALE, 1.5, enamel), block(0.08, DEEP * SCALE, 1.5, enamel), block(1, DEEP * SCALE, 0.08, enamel, 0, 0, 0.72), block(1, DEEP * SCALE, 0.08, enamel, 0, 0, -0.72)];
    const stripe = block(1, 0.07, 1.56, paint(CHALK));
    const crate = block(1, 1, 1, metal(BRASS));
    const tag = new Tag(0.28);
    boat.add(floor, left, right, front, back, stripe, crate, tag.mesh);
    const sea = clear(block(4.4, SURFACE, 2.1, glass('#2f86c9', 0.42), 0, SURFACE / 2));
    sea.renderOrder = 2;
    const edges = [-2.24, 2.24].flatMap((x) => [-1.09, 1.09].map((z) => block(0.07, 2.75, 0.07, paint(INK), x, 1.375, z)));
    const rims = [0.03, 2.75].flatMap((y) => [block(4.55, 0.07, 0.07, paint(INK), 0, y, 1.09), block(4.55, 0.07, 0.07, paint(INK), 0, y, -1.09)]);
    stage.props.add(boat, sea, ...edges, ...rims);
    const bottom = (deep: number, drop: number) => SURFACE - (deep + drop) * SCALE;
    const pair = ({ deep, drop }: { deep: number; drop: number }, { cargo, width, water }: typeof SHOW) => {
      const y = bottom(deep, drop);
      const lift = WATER[water]! * width * LONG * deep;
      return [arrow('gravity', 0, y + 0.75, 0, -(BOAT + cargo) * 0.06), arrow('buoyancy', 0, y, 0, Math.max(0.001, lift * 0.06))];
    };
    return {
      bounds: { left: -2.8, right: 4.2, bottom: -0.7, top: 3.9 },
      draw({ deep, drop, tip }, { cargo, width }) {
        const w = width * SCALE;
        const h = DEEP * SCALE;
        boat.position.set(0, bottom(deep, drop), 0);
        boat.rotation.z = tip;
        for (const part of [floor, front, back, stripe]) part.scale.x = w;
        stripe.scale.x = w + 0.04;
        stripe.position.y = h - 0.06;
        floor.position.y = 0.04;
        left.position.set(-w / 2 + 0.04, h / 2, 0);
        right.position.set(w / 2 - 0.04, h / 2, 0);
        front.position.y = back.position.y = h / 2;
        const size = Math.cbrt(cargo / 30) * 1.25;
        crate.visible = cargo > 0;
        crate.scale.set(Math.min(size, w - 0.25), size, size);
        crate.position.y = 0.08 + size / 2;
        tag.at(0, Math.max(h, size + 0.08) + 0.24, 0.3).text = `${(BOAT + cargo).toFixed(1)} kg`;
      },
      readouts: ({ deep, drop }, { cargo, width, water }) => [
        { label: 'Total weight', value: `${((BOAT + cargo) * 9.8).toFixed(0)} N`, amount: (BOAT + cargo) / 32 },
        { label: drop > 0 ? 'Push at the rim' : 'Water’s push', value: `${(WATER[water]! * width * LONG * deep * 9.8).toFixed(0)} N`, amount: (WATER[water]! * width * LONG * deep) / 32 },
      ],
      forces: (state, values) => pair(state, values),
      views: {
        boat: (state, values) => ({ focus: around(0, bottom(state.deep, state.drop) + 0.5, 3.1), forces: pair(state, values) }),
        pressure: ({ deep, drop }, { width }) => {
          const [y, w] = [bottom(deep, drop), width * SCALE];
          const push = (d: number) => 0.12 + d * 4;
          const sides = [0.35, 0.8].flatMap((part) => {
            const long = push(deep * part);
            const at = y + deep * SCALE * (1 - part);
            return [arrow('pressure', -w / 2 - long, at, long, 0, ''), arrow('pressure', w / 2 + long, at, -long, 0, '')];
          });
          const under = [-0.35, 0, 0.35].map((part) => arrow('pressure', part * w, y - push(deep), 0, push(deep), part ? '' : 'P'));
          return { focus: around(0, y + 0.25, 3), forces: deep > 0.01 ? [...sides, ...under] : [] };
        },
      },
    };
  },
});
