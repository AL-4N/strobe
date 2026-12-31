import { Board, cart, COBALT, sample, TOMATO } from '../stage/parts.ts';
import { bench, flash, INK } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

const GOAL = { start: 1, velocity: 3, acceleration: -1.5 };
const END = 4;
const place = ({ start, velocity, acceleration }: typeof GOAL, t: number) => start + velocity * t + 0.5 * acceleration * t * t;

/** When the cart would first leave the 0 to 8 m track, or the end of the graph. */
function leaves(values: typeof GOAL) {
  for (let t = 0; t < END; t += 0.005) if (place(values, t) < -0.02 || place(values, t) > 8.02) return t;
  return END;
}

export default defineLevel({
  id: 'trace-the-graph',
  title: 'Trace the graph',
  brief: 'The dotted line is a motion somebody else recorded. Set up your cart so its line lands on top.',
  verb: 'Go',
  overlayLabel: 'Motion arrows',
  controls: {
    start: { label: 'Start position', symbol: 'x₀', unit: 'm', min: 0, max: 8, step: 0.1, start: 3 },
    velocity: { label: 'Start velocity', symbol: 'v₀', unit: 'm/s', min: -4, max: 4, step: 0.1, start: 1 },
    acceleration: { label: 'Acceleration', symbol: 'a', unit: 'm/s²', min: -3, max: 3, step: 0.1, start: 0 },
  },
  every: 0.4,
  goals: [
    { id: 'place', text: 'Start where the graph starts' },
    { id: 'slope', text: 'Leave with the same velocity too' },
    { id: 'match', text: 'Stay on the line all the way' },
  ],
  steps: {
    default: [
      {
        title: 'Steepness is velocity',
        text: 'Slide through the motion. Where the line is steep, the cart is quick. Where it’s flat, the cart has stopped. Where it falls, the cart is coming back.',
        math: 'v = {Δx}/{Δt}',
        view: 'both',
        values: GOAL,
        at: 0.1,
        scrub: 'Move the clock',
        ask: {
          question: 'Where on the graph is the cart moving fastest?',
          choices: ['At the highest point', 'Where the line is steepest', 'Halfway along'],
          right: 1,
          because: 'Height tells you where the cart is. Steepness tells you how fast that is changing.',
        },
      },
      {
        title: 'Stopped, but still accelerating',
        text: 'This is the very top of the curve. The velocity is zero for an instant, but the acceleration is the same as ever, already pulling the cart back.',
        sheet: ['velocity'],
        math: '0 = v_0 + at  "so"  t = -v_0/a',
        view: 'cart',
        values: GOAL,
        at: 0.5,
      },
      {
        title: 'Which way it bends',
        text: 'The line bends downward all the way along, so the velocity keeps dropping by the same amount each second. That’s a steady negative acceleration.',
        math: ['a = {Δv}/{Δt} < 0', 'v = v_0 + at'],
        view: 'graph',
        values: GOAL,
        at: 0.8,
        scrub: 'Move the clock',
      },
      {
        title: 'Reading off all three',
        text: 'The start height gives *x₀* = 1 m. The first bit of slope gives *v₀* = 3 m/s. The top comes at 2 s, so 3 m/s disappears in 2 s, which gives *a*.',
        sheet: ['position'],
        math: ['x = x_0 + v_0 t + 1/2 at^2', 'x = 1 + 3t - 0.75t^2'],
        view: 'graph',
        values: GOAL,
        at: 1,
      },
    ],
  },
  plan(values) {
    const time = leaves(values);
    let worst = 0;
    for (let t = 0; t <= END; t += 0.05) worst = Math.max(worst, Math.abs(place(values, t) - place(GOAL, t)));
    const right = { start: near(values.start, GOAL.start, 0.01), velocity: near(values.velocity, GOAL.velocity, 0.01) };
    const match = worst < 0.25;
    return {
      time,
      at: (t) => ({ t, x: place(values, t), v: values.velocity + values.acceleration * t }),
      sounds: [{ at: 0, play: 'scrape', loud: 0.3, last: time }],
      result: {
        headline: match ? 'Right on the line' : time < END ? `Ran out of track after ${time.toFixed(1)} s` : `Up to ${worst.toFixed(1)} m off the line`,
        met: met({ place: right.start, slope: right.start && right.velocity, match }),
      },
    };
  },
  rig(stage) {
    stage.floor = -0.34;
    const light = flash(8.6, -1.7, 2.6, -0.95);
    light.position.y = -0.34;
    const mine = cart(TOMATO, 0.6);
    const board = new Board({ at: [3.6, 2.85], size: [5.8, 3], x: { from: 0, to: 4, label: 'time (s)', every: 1 }, y: { from: 0, to: 6, label: 'position (m)', every: 1 } });
    stage.props.add(bench(8, -0.8, 9.2), light, board.group, mine);
    const motion = (x: number, v: number, a: number) => [arrow('velocity', x, 0.62, v * 0.4, 0), arrow('acceleration', x, 0.92, a * 0.4, 0)];
    const all = { left: -0.7, right: 9.1, bottom: -0.75, top: 5 };
    return {
      trail: [mine],
      bounds: all,
      draw({ t, x }, values) {
        mine.position.x = x;
        board.draw((plot) => {
          plot.curve(sample((s) => place(GOAL, s), 0, END), INK, { dash: true, width: 11 });
          if (t > 0) plot.curve(sample((s) => place(values, s), 0, t).filter(([, y]) => y >= 0 && y <= 6), TOMATO);
          if (x >= 0 && x <= 6) plot.dot(t, x, COBALT);
        });
      },
      readouts: ({ x, v }) => [
        { label: 'Position', value: `${x.toFixed(1)} m`, amount: x / 8 },
        { label: 'Velocity', value: `${v.toFixed(1).replace('-', '−')} m/s`, amount: v / 6, signed: true },
      ],
      forces: ({ x, v }, { acceleration }) => motion(x, v, acceleration),
      drag: ({ x }) => ({ start: x }),
      views: {
        both: ({ x, v }) => ({ focus: { ...all, center: true }, forces: [arrow('velocity', x, 0.62, v * 0.4, 0)] }),
        cart: ({ x, v }, { acceleration }) => ({ focus: around(x, 0.6, 2.4), forces: motion(x, v, acceleration) }),
        graph: () => ({ focus: board.frame, forces: [] }),
      },
    };
  },
});
