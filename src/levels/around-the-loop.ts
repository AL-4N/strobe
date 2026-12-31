import * as THREE from 'three';
import { Board, clear, disc, glass, table } from '../stage/parts.ts';
import { BRASS, INK, metal, paint, post, STEEL } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

const SMALL = 1;
const [LONG, SHORT] = [1.5, 0.8];
const TIME = 2 * (LONG + SHORT);
const SHOW = { out: 250, back: 100, big: 3 };
/** Scene metres of piston travel per litre. */
const LIFT = 0.62;

/** Net work done by the gas in one trip round the rectangle. A kilopascal times a litre is a joule. */
export const loopWork = (out: number, back: number, big: number) => (out - back) * (big - SMALL);

export default defineLevel({
  id: 'around-the-loop',
  title: 'Around the loop',
  brief: 'Heat and cool the gas so the piston goes up and comes back. Set the pressure for each trip.',
  verb: 'Go around',
  overlayLabel: 'Force arrows',
  controls: {
    out: { label: 'Going up', symbol: 'P₁', unit: 'kPa', min: 50, max: 300, step: 10, start: 150 },
    back: { label: 'Coming back', symbol: 'P₂', unit: 'kPa', min: 50, max: 300, step: 10, start: 100 },
    big: { label: 'Largest volume', symbol: 'V₂', unit: 'L', min: 1.5, max: 4, step: 0.1, start: 2 },
  },
  goals: [
    { id: 'lots', text: 'Get at least 400 J of work out of one loop' },
    { id: 'gentle', text: 'Get 200 J without going over 150 kPa' },
    { id: 'fridge', text: 'Run it backward, so the gas takes in work' },
  ],
  steps: {
    default: [
      {
        title: 'The gas pushes the piston up',
        text: 'Gas pressure pushes up on the piston. Its load pushes down just as hard, so it rises smoothly. The equation sheet counts work done on the gas, which is why it has a minus sign. The work done by the gas is the same size, but positive.',
        sheet: ['pressure', 'gasWork'],
        math: 'W_"by gas" = PΔV',
        view: 'piston',
        values: SHOW,
        at: 0.12,
        scrub: 'Move the piston',
      },
      {
        title: 'Work is area',
        text: 'On this graph, pressure times change in volume is the area under the line. This is the work done on the way up.',
        math: 'W_"up" = P_1 (V_2 - V_1)',
        view: 'graph',
        values: SHOW,
        at: LONG / TIME,
      },
      {
        title: 'Coming back costs less',
        text: 'First the gas cools with the piston held still, and the pressure drops. Now pushing the piston back down takes less work than the gas gave on the way up.',
        sheet: ['idealGas'],
        math: 'W_"back" = P_2 (V_2 - V_1)',
        view: 'piston',
        values: SHOW,
        at: 0.65,
      },
      {
        title: 'What’s left is inside the loop',
        text: 'Work out minus work in is the area inside the rectangle. Here that is 150 kPa times 2 L, or 300 J.',
        sheet: ['firstLaw', 'gasEnergy'],
        math: 'W_"net" = (P_1 - P_2)(V_2 - V_1)',
        view: 'graph',
        values: SHOW,
        at: 1,
        ask: {
          question: 'After one loop the gas is back where it started. How much has its internal energy changed?',
          choices: ['Up', 'Down', 'Not at all'],
          right: 2,
          because: 'Internal energy depends only on the state the gas is in, and it’s the same state. So the work must have been paid for with heat.',
        },
      },
      {
        title: 'Backward, it’s a refrigerator',
        text: 'Go up at low pressure and come back at high pressure. Now you put work in, and the gas carries heat from the cold side to the hot side.',
        math: 'W_"net" < 0',
        view: 'graph',
        values: { out: 100, back: 250, big: 3 },
        at: 1,
      },
    ],
  },
  plan({ out, back, big }) {
    const work = loopWork(out, back, big);
    return {
      time: TIME,
      at(t) {
        const ease = (part: number) => THREE.MathUtils.smoothstep(part, 0, 1);
        if (t < LONG) { const s = ease(t / LONG); return { leg: 0, p: out, V: SMALL + (big - SMALL) * s, work: out * (big - SMALL) * s, heat: 1 }; }
        if (t < LONG + SHORT) { const s = ease((t - LONG) / SHORT); return { leg: 1, p: out + (back - out) * s, V: big, work: out * (big - SMALL), heat: Math.sign(back - out) }; }
        if (t < 2 * LONG + SHORT) { const s = ease((t - LONG - SHORT) / LONG); return { leg: 2, p: back, V: big - (big - SMALL) * s, work: out * (big - SMALL) - back * (big - SMALL) * s, heat: -1 }; }
        const s = ease((t - 2 * LONG - SHORT) / SHORT);
        return { leg: 3, p: back + (out - back) * s, V: SMALL, work, heat: t >= TIME ? 0 : Math.sign(out - back) };
      },
      sounds: [{ at: 0, play: 'whoosh', last: LONG, loud: 0.6 }, { at: LONG, play: 'click', loud: 0.6 }, { at: LONG + SHORT, play: 'whoosh', last: LONG, loud: 0.4 }, { at: 2 * LONG + SHORT, play: 'click', loud: 0.6 }],
      result: {
        headline: work > 0 ? `${work.toFixed(0)} J of work out` : work < 0 ? `${(-work).toFixed(0)} J of work put in` : 'No work either way',
        met: met({ lots: work >= 400 - 1e-6, gentle: near(work, 200, 5) && Math.max(out, back) <= 150, fridge: work < -1e-6 }),
      },
    };
  },
  rig(stage) {
    table(stage, -1.7, 7.7, { light: -1.2, height: 3.6 });
    const base = 0.45;
    const wall = clear(disc(0.86, 3, glass('#eef6ff', 0.22), 0, base + 1.5));
    const gas = clear(disc(0.8, 1, new THREE.MeshPhysicalMaterial({ transparent: true, opacity: 0.55, roughness: 0.3, depthWrite: false })));
    const piston = disc(0.81, 0.16, metal(STEEL));
    const stem = post(0, 0, 0, 0.5, 0.07, metal(STEEL));
    const load = disc(0.55, 1, metal(BRASS));
    const plate = new THREE.MeshPhysicalMaterial({ color: '#8d93a8', roughness: 0.4 });
    const hob = disc(1, 0.22, plate, 0, base - 0.12);
    const board = new Board({ at: [4.6, 2.45], size: [5, 3.3], x: { from: 0, to: 4.4, label: 'volume (L)', every: 1 }, y: { from: 0, to: 330, label: 'pressure (kPa)', every: 100 } });
    stage.props.add(gas, wall, piston, stem, load, hob, disc(1.1, 0.26, paint(INK), 0, 0.13), board.group);
    const [cold, hot, idle] = [new THREE.Color('#3c7de0'), new THREE.Color('#ff5a36'), new THREE.Color('#8d93a8')];
    const pair = (p: number, V: number) => {
      const y = base + V * LIFT;
      return [arrow('pressure', 0, y, 0, p * 0.0042), arrow('push', 0, y + 0.08, 0, -p * 0.0042, 'F_load')];
    };
    return {
      bounds: { left: -1.6, right: 7.5, bottom: -0.7, top: 4.5 },
      draw({ leg, p, V, heat }, values, t) {
        const top = base + V * LIFT;
        gas.scale.y = V * LIFT;
        gas.position.y = base + (V * LIFT) / 2;
        (gas.material as THREE.MeshPhysicalMaterial).color.copy(cold).lerp(hot, Math.min(1, Math.sqrt((p * V) / 900)));
        piston.position.y = top + 0.08;
        stem.position.y = top + 0.4;
        load.scale.set(1, 0.12 + p / 420, 1);
        load.position.y = top + 0.62 + (0.12 + p / 420) / 2;
        plate.color.copy(heat > 0 ? hot : heat < 0 ? cold : idle);
        plate.emissive.copy(plate.color).multiplyScalar(heat ? 0.55 : 0);
        const { out, back, big } = values;
        const corners: [number, number][] = [[SMALL, out], [big, out], [big, back], [SMALL, back], [SMALL, out]];
        board.draw((plot) => {
          plot.curve(corners, '#a4a5bd', { width: 5 });
          if (!t) return;
          // Work out is the area under the top line. Coming back takes its own area away again.
          const under = leg === 0 || leg === 2 ? V : leg === 1 ? big : SMALL;
          const color = out >= back ? 'rgb(240 101 74 / 0.42)' : 'rgb(60 95 216 / 0.38)';
          if (under > SMALL) plot.area([[SMALL, out], [under, out]], color);
          if (leg > 1) plot.area([[under, out], [big, out], [big, back], [under, back]], color, true);
          plot.curve([...corners.slice(0, leg + 1), [V, p]], INK, { width: 9 });
          plot.dot(V, p);
        });
      },
      readouts: ({ p, V, work }) => [
        { label: 'Work so far', value: `${work.toFixed(0).replace('-', '−')} J`, amount: work / 900, signed: true },
        { label: 'Temperature', value: `${(p * V).toFixed(0)} K`, amount: (p * V) / 1200 },
      ],
      forces: ({ p, V }) => pair(p, V),
      views: {
        piston: ({ p, V }) => ({ focus: around(0, base + V * LIFT + 0.2, 3.7), forces: pair(p, V) }),
        graph: () => ({ focus: board.frame, forces: [] }),
      },
    };
  },
});
