import { cart, COBALT, flag, TOMATO } from '../stage/parts.ts';
import { bench, flash } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

const FLAG = 4;
const HALF = 0.3;
const SHOW = { blue: 1.5, red: 3, start: 12 };

export default defineLevel({
  id: 'meet-in-the-middle',
  title: 'Meet in the middle',
  brief: 'Both carts leave at the same moment and keep a steady speed. Make their noses touch at the flag. The wider the gap between copies, the faster the cart.',
  verb: 'Go',
  overlayLabel: 'Velocity arrows',
  controls: {
    blue: { label: 'Blue’s speed', symbol: 'v₁', unit: 'm/s', min: 0.5, max: 3, step: 0.1, start: 1.5 },
    red: { label: 'Red’s speed', symbol: 'v₂', unit: 'm/s', min: 0.5, max: 3, step: 0.1, start: 1.5 },
    start: { label: 'Red’s start line', symbol: 'x', unit: 'm', min: 5, max: 12, step: 0.1, start: 10 },
  },
  every: 0.5,
  goals: [
    { id: 'flag', text: 'Meet at the flag' },
    { id: 'quick', text: 'Meet there in under 2 seconds' },
    { id: 'double', text: 'Meet there with red going twice as fast as blue' },
  ],
  steps: {
    default: [
      {
        title: 'The clock is shared',
        text: 'Both carts leave together and touch at one moment, so they travel for the same time. Red is twice as fast, so it covers twice the distance: 8 m against 4 m.',
        sheet: ['position'],
        math: 't = d_1/v_1 = d_2/v_2',
        view: 'both',
        values: SHOW,
        at: 0.45,
        scrub: 'Move the clock',
        ask: {
          question: 'Red is twice as fast as blue. When they meet, how far has red gone?',
          choices: ['The same distance', 'Twice as far', 'Four times as far'],
          right: 1,
          because: 'Same time, double the speed, double the distance.',
        },
      },
      {
        title: 'Steady speed, balanced forces',
        text: 'Up close, the bench holds the cart up exactly as hard as gravity pulls it down. Nothing pushes it forward, and nothing needs to. Steady motion carries on by itself.',
        sheet: ['newton'],
        math: '∑ F = F_N - mg = 0  "so"  a = 0',
        view: 'blue',
        values: SHOW,
        at: 0.45,
      },
      {
        title: 'The gap closes at both speeds',
        text: 'Sit on the blue cart and red comes at you at *v₁ + v₂*. Divide the starting gap by that and you have the time.',
        math: ['D = v_1 t + v_2 t', 't = D/{v_1 + v_2}'],
        view: 'gap',
        values: SHOW,
        at: 0.7,
        scrub: 'Move the clock',
      },
      {
        title: 'Placing the start line',
        text: 'Work backward from the flag. Blue’s trip sets the time. Red has to start that many seconds’ worth of travel away from the flag.',
        math: 'x_"start" = 4 "m" + v_2 t',
        view: 'meet',
        values: SHOW,
        at: 1,
      },
    ],
  },
  plan({ blue, red, start }) {
    const time = start / (blue + red);
    const where = blue * time;
    const flagged = near(where, FLAG, 0.06);
    const off = where - FLAG;
    return {
      time,
      at: (t) => ({ blue: blue * t, red: start - red * t }),
      sounds: [{ at: time, play: 'clack', loud: 0.8 }],
      result: {
        headline: flagged ? 'Met at the flag' : `Met ${Math.abs(off).toFixed(2)} m ${off < 0 ? 'before' : 'past'} the flag`,
        met: met({ flag: flagged, quick: flagged && time < 2, double: flagged && near(red, 2 * blue, 0.01) }),
      },
    };
  },
  rig(stage) {
    stage.floor = -0.34;
    const light = flash(1.6, -1.9, 3, 0.95);
    light.position.y = -0.34;
    const [blue, red] = [cart(COBALT, 0.6), cart(TOMATO, 0.6)];
    stage.props.add(bench(12, -1.2, 13.2), light, flag(FLAG, 1.7), blue, red);
    const speeds = (state: { blue: number; red: number }, v1: number, v2: number) => [
      arrow('velocity', state.blue - HALF, 0.62, v1 * 0.45, 0, 'v_1'),
      arrow('velocity', state.red + HALF, 0.62, -v2 * 0.45, 0, 'v_2'),
    ];
    return {
      trail: [blue, red],
      bounds: { left: -1.2, right: 13.2, bottom: -0.8, top: 2.9 },
      draw(state) {
        blue.position.x = state.blue - HALF;
        red.position.x = state.red + HALF;
      },
      readouts: (state, { start }) => [
        { label: 'Blue has gone', value: `${state.blue.toFixed(1)} m`, amount: state.blue / 12 },
        { label: 'Red has gone', value: `${(start - state.red).toFixed(1)} m`, amount: (start - state.red) / 12 },
      ],
      forces: (state, { blue: v1, red: v2 }) => speeds(state, v1, v2),
      drag: ({ x }) => ({ start: x - HALF }),
      views: {
        both: (state, { blue: v1, red: v2 }) => ({ focus: { left: -1, right: 13, bottom: -1, top: 3, center: true }, forces: speeds(state, v1, v2) }),
        blue: (state, { blue: v1 }) => {
          const x = state.blue - HALF;
          return {
            focus: around(x, 0.45, 2.6),
            forces: [arrow('gravity', x, 0.25, 0, -0.7), arrow('normal', x, 0.25, 0, 0.7), arrow('velocity', x + 0.32, 0.25, v1 * 0.45, 0)],
          };
        },
        gap: (state, { blue: v1, red: v2 }) => ({
          focus: { left: state.blue - 1.6, right: state.red + 1.6, bottom: -0.8, top: 2, center: true },
          forces: [...speeds(state, v1, v2), arrow('length', state.blue, 1.5, state.red - state.blue, 0, 'D')],
        }),
        meet: (state, { blue: v1, red: v2 }) => ({ focus: around(FLAG, 0.8, 3), forces: speeds(state, v1, v2) }),
      },
    };
  },
});
