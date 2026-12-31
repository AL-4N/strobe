import { block, Board, cart, COBALT, Coil, sample, table, Tag, TOMATO, v } from '../stage/parts.ts';
import { BRASS, INK, metal, paint } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

const RIVAL = { mass: 1, stiffness: 40 };
const PULL = 0.55;
/** Where each cart rests, and the wall its spring is fixed to. */
const LANES = { blue: { wall: -4.4, rest: -2.3 }, red: { wall: 4.4, rest: 2.3 } };
const TIME = 4;
const SHOW = { mass: 4, stiffness: 160 };

export const period = (mass: number, stiffness: number) => 2 * Math.PI * Math.sqrt(mass / stiffness);

/** A note each time a cart gets back to where it started. */
const returns = (beat: number, pitch: number) => Array.from({ length: 1 + Math.floor(TIME / beat) }, (_, n) => ({ at: n * beat, play: 'ping' as const, pitch, loud: 0.5 }));

export default defineLevel({
  id: 'two-springs',
  title: 'Two springs',
  brief: 'The blue cart is 1 kg on a 40 N/m spring. Set up the red one, then let both go and compare their beats.',
  verb: 'Let go',
  overlayLabel: 'Spring force',
  controls: {
    mass: { label: 'Red cart’s mass', symbol: 'm', unit: 'kg', min: 0.5, max: 4, step: 0.5, start: 2 },
    stiffness: { label: 'Red’s spring', symbol: 'k', unit: 'N/m', min: 10, max: 160, step: 10, start: 40 },
  },
  goals: [
    { id: 'match', text: 'Keep time with blue, using a different mass' },
    { id: 'heavy', text: 'Keep time with the heaviest cart' },
    { id: 'double', text: 'Take exactly twice as long as blue' },
  ],
  steps: {
    default: [
      {
        title: 'The spring always aims for home',
        text: 'Pulled out, the spring pulls the cart back. At the middle there’s no force at all, but the cart is moving fastest, so it shoots straight past.',
        sheet: ['spring', 'newton'],
        math: 'a = -k/m x',
        view: 'red',
        values: SHOW,
        at: 0,
        scrub: 'Move the clock',
        ask: {
          question: 'Pull the cart twice as far before letting go. How long does one swing take?',
          choices: ['Twice as long', 'The same time', 'Half as long'],
          right: 1,
          because: 'It has twice as far to go, but the spring pulls twice as hard, so it goes twice as fast.',
        },
      },
      {
        title: 'A tug of war: stiffness against mass',
        text: 'A stiffer spring hurries the cart. More mass makes it sluggish. Only their ratio sets the time.',
        sheet: ['springPeriod', 'period'],
        math: 'f = 1/{2π} sqrt{k/m}',
        view: 'both',
        values: SHOW,
        at: 0.1,
        scrub: 'Move the clock',
      },
      {
        title: 'Same ratio, same beat',
        text: 'Four times the mass on a spring four times as stiff. The two lines on the graph land on each other.',
        sheet: ['oscillation'],
        math: '{4m}/{4k} = m/k',
        view: 'graph',
        values: SHOW,
        at: 1,
      },
      {
        title: 'Twice as long means four times the ratio',
        text: 'The ratio is under a square root. Four times the mass on the same spring takes twice as long.',
        math: '2π sqrt{{4m}/k} = 2T',
        view: 'graph',
        values: { mass: 4, stiffness: 40 },
        at: 1,
      },
    ],
  },
  plan({ mass, stiffness }) {
    const [mine, theirs] = [period(mass, stiffness), period(RIVAL.mass, RIVAL.stiffness)];
    const ratio = mine / theirs;
    const match = near(ratio, 1, 0.005);
    return {
      time: TIME,
      at: (t) => ({ t, red: Math.cos((2 * Math.PI * t) / mine), blue: Math.cos((2 * Math.PI * t) / theirs) }),
      sounds: [...returns(theirs, 587), ...returns(mine, 880)],
      result: {
        headline: match ? 'In step with blue' : `Red takes ${ratio.toFixed(2)} times as long as blue`,
        met: met({ match: match && !near(mass, RIVAL.mass, 0.01), heavy: match && mass >= 4, double: near(ratio, 2, 0.01) }),
      },
    };
  },
  rig(stage) {
    table(stage, -4.9, 4.9, { light: 4.5, height: 3.2 });
    const board = new Board({ at: [0, 2.75], size: [5.2, 2.2], x: { from: 0, to: TIME, label: 'time (s)', every: 1 }, y: { from: -1.25, to: 1.25, label: 'position' } });
    const carts = { red: cart(TOMATO, 0.7), blue: cart(COBALT, 0.7) };
    const loads = { red: block(0.44, 0.3, 0.34, metal(BRASS)), blue: block(0.44, 0.3, 0.34, metal(BRASS)) };
    const springs = { red: new Coil(0.13, 10, metal(BRASS), 0.02), blue: new Coil(0.13, 10, metal(BRASS), 0.02) };
    const tags = { red: new Tag(0.28), blue: new Tag(0.28) };
    const who = ['red', 'blue'] as const;
    for (const one of who) {
      const { wall, rest } = LANES[one];
      stage.props.add(carts[one], loads[one], springs[one].mesh, tags[one].mesh, block(0.16, 0.75, 0.9, paint(INK), wall, 0.375), block(0.03, 0.03, 0.8, paint(INK), rest, 0.015));
    }
    stage.props.add(board.group);
    const side = (one: 'red' | 'blue') => Math.sign(LANES[one].wall);
    /** Both start pulled toward the middle, away from their walls. */
    const x = (one: 'red' | 'blue', part: number) => LANES[one].rest - side(one) * part * PULL;
    const pull = (one: 'red' | 'blue', part: number, stiffness: number) => arrow('spring', x(one, part), 0.26, side(one) * part * Math.min(1.5, stiffness * 0.012 + 0.25), 0);
    return {
      bounds: { left: -4.7, right: 4.7, bottom: -0.7, top: 4.5 },
      draw({ t, red, blue }, { mass, stiffness }) {
        for (const [one, part, m, k] of [['red', red, mass, stiffness], ['blue', blue, RIVAL.mass, RIVAL.stiffness]] as const) {
          const at = x(one, part);
          const size = Math.cbrt(m / 1.6);
          carts[one].position.x = at;
          loads[one].position.set(at, 0.4 + 0.15 * size, 0);
          loads[one].scale.setScalar(size);
          springs[one].set(v(LANES[one].wall - side(one) * 0.08, 0.26), v(at + side(one) * 0.35, 0.26));
          springs[one].mesh.scale.x = springs[one].mesh.scale.z = 0.75 + k / 220;
          tags[one].at(LANES[one].rest, 1.15 + 0.12 * size, 0.2).text = `${m} kg, ${k} N/m`;
        }
        board.draw((plot) => {
          const line = (T: number) => (s: number) => Math.cos((2 * Math.PI * s) / T);
          if (t <= 0) return;
          plot.curve(sample(line(period(RIVAL.mass, RIVAL.stiffness)), 0, t, 160), COBALT, { width: 13 });
          plot.curve(sample(line(period(mass, stiffness)), 0, t, 160), TOMATO, { width: 6 });
        });
      },
      readouts: (_, { mass, stiffness }) => [
        { label: 'Red’s period', value: `${period(mass, stiffness).toFixed(2)} s`, amount: period(mass, stiffness) / 4 },
        { label: 'Blue’s period', value: `${period(RIVAL.mass, RIVAL.stiffness).toFixed(2)} s`, amount: period(RIVAL.mass, RIVAL.stiffness) / 4 },
      ],
      forces: ({ red, blue }, { stiffness }) => [pull('red', red, stiffness), pull('blue', blue, RIVAL.stiffness)],
      views: {
        red: ({ red }, { stiffness }) => {
          const at = x('red', red);
          return { focus: around(LANES.red.rest + 0.4, 0.5, 2.4), forces: [pull('red', red, stiffness), arrow('gravity', at, 0.26, 0, -0.5), arrow('normal', at, 0.26, 0, 0.5)] };
        },
        both: ({ red, blue }, { stiffness }) => ({ focus: { left: -4.7, right: 4.7, bottom: -0.6, top: 4.2, center: true }, forces: [pull('red', red, stiffness), pull('blue', blue, RIVAL.stiffness)] }),
        graph: () => ({ focus: board.frame, forces: [] }),
      },
    };
  },
});
