import * as THREE from 'three';
import { block, Board, cart, COBALT, flag, table, TOMATO } from '../stage/parts.ts';
import { BRASS, INK, metal, paint, prop } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

/** The station is this far along, and the track ends a little after it. */
const STATION = 6;
const TRACK = 7.6;
const [START, SCALE] = [-3.75, 1];
const DECK = 0.16;
const SHOW = { pickup: 3, fade: 0.8 };

export const speedAt = (pickup: number, fade: number, t: number) => pickup * t - fade * t * t;
export const placeAt = (pickup: number, fade: number, t: number) => (pickup * t * t) / 2 - (fade * t ** 3) / 3;
/** When the speed is back to zero, and how far the cart has gone by then. */
export const stops = (pickup: number, fade: number) => ({ time: pickup / fade, far: pickup ** 3 / (6 * fade * fade), top: pickup ** 2 / (4 * fade) });

export default defineLevel({
  id: 'smooth-ride',
  title: 'Smooth ride',
  brief: 'This tram’s speed follows v = at − bt². It picks up quickly, eases off and stops by itself. Make it stop at the station, 6 m away.',
  verb: 'Go',
  overlayLabel: 'Motion arrows',
  every: 0.12,
  controls: {
    pickup: { label: 'Pickup', symbol: 'a', unit: 'm/s²', min: 1, max: 6, step: 0.1, start: 3 },
    fade: { label: 'Ease off', symbol: 'b', unit: 'm/s³', min: 0.2, max: 3, step: 0.01, start: 1 },
  },
  goals: [
    { id: 'station', text: 'Stop at the station' },
    { id: 'quick', text: 'Get there in under 3 seconds' },
    { id: 'gentle', text: 'Get there without ever going faster than 2 m/s' },
  ],
  steps: {
    default: [
      {
        title: 'The push keeps changing',
        text: 'Acceleration is the slope of the speed. Here it starts at *a* and drops steadily, so the usual formulas for constant acceleration don’t work.',
        sheet: ['velocityIntegral'],
        math: '{dv}/{dt} = a - 2bt',
        view: 'cart',
        values: SHOW,
        at: 0.2,
        scrub: 'Move the tram',
        ask: {
          question: 'When is the tram going fastest?',
          choices: ['When its acceleration reaches zero', 'When its acceleration is biggest', 'Just before it stops'],
          right: 0,
          because: 'As long as the acceleration is positive, the speed is still growing. It peaks at the moment that stops being true.',
        },
      },
      {
        title: 'Find the top of the curve',
        text: 'Set the slope to zero to find the time of the top speed. It’s exactly halfway through the ride, and the top speed is *a*²/4*b*.',
        math: ['a - 2bt = 0  "so"  t = a/{2b}', 'v_"max" = a^2/{4b}'],
        view: 'graph',
        values: SHOW,
        at: 0.5,
      },
      {
        title: 'Distance is the area',
        text: 'In a sliver of time *dt* the tram moves *v dt*, a thin strip under the curve. Add up all the strips and you have the distance.',
        sheet: ['distanceIntegral'],
        math: 'x = ∫_0^t v dt = 1/2 at^2 - 1/3 bt^3',
        view: 'graph',
        values: SHOW,
        at: 0.7,
        scrub: 'Fill the area',
      },
      {
        title: 'When does it stop?',
        text: 'The speed is zero twice: once at the start, and once when the *bt*² has caught up with the *at*.',
        math: 'at - bt^2 = 0  "so"  T = a/b',
        view: 'graph',
        values: SHOW,
        at: 1,
      },
      {
        title: 'Put the two together',
        text: 'Use that time in the distance and it all collapses. Twice the pickup goes eight times as far. Twice the easing off goes a quarter as far.',
        math: 'x = a^3/{6b^2}',
        view: 'whole',
        values: { pickup: 4, fade: 1.33 },
        at: 1,
      },
    ],
  },
  plan({ pickup, fade }) {
    const { time, far, top } = stops(pickup, fade);
    const crashes = far > TRACK;
    let end = time;
    if (crashes) {
      // It hits the buffers partway, so look for the moment by halving.
      let early = 0;
      for (let i = 0; i < 40; i++) {
        const half = (early + end) / 2;
        if (placeAt(pickup, fade, half) < TRACK) early = half;
        else end = half;
      }
    }
    const there = !crashes && near(far, STATION, 0.06);
    const off = far - STATION;
    return {
      time: end,
      marks: { top: Math.min(end, time / 2) },
      at: (t) => ({ t, x: Math.min(TRACK, placeAt(pickup, fade, t)), v: Math.max(0, speedAt(pickup, fade, t)), a: pickup - 2 * fade * t }),
      sounds: [{ at: 0, play: 'click' }, { at: 0.01, play: 'hum', pitch: 170, loud: 0.45, last: end }, ...(crashes ? [{ at: end, play: 'clack' as const }] : there ? [{ at: end, play: 'ping' as const }] : [])],
      result: {
        headline: crashes ? 'It hit the buffers at the end of the track' : there ? `Stopped at the station after ${time.toFixed(2)} s` : `Stopped ${Math.abs(off).toFixed(2)} m ${off < 0 ? 'short of' : 'past'} the station`,
        met: met({ station: there, quick: there && time < 3, gentle: there && top <= 2 + 1e-9 }),
      },
    };
  },
  rig(stage) {
    table(stage, -4.6, 5, { light: 4.6, height: 3.3 });
    const tram = cart(TOMATO, 0.7);
    tram.position.y = DECK;
    const board = new Board({ at: [0.1, 3.05], size: [6.4, 2.5], x: { from: 0, to: 6, label: 'time (s)', every: 1 }, y: { from: 0, to: 5, label: 'speed (m/s)', every: 1 } });
    const goal = flag(START + STATION * SCALE, 1.35, '#2fae6b', -0.45);
    const steel = metal('#a9afc0');
    const long = TRACK * SCALE + 0.9;
    const middle = START + (TRACK * SCALE) / 2;
    stage.props.add(
      tram, board.group, goal,
      ...[-0.24, 0.24].map((z) => block(long, 0.06, 0.07, steel, middle, DECK - 0.03, z)),
      ...Array.from({ length: 16 }, (_, i) => block(0.14, 0.09, 0.8, paint(INK), START - 0.35 + (i / 15) * (long - 0.2), 0.045)),
      block(0.12, 0.6, 0.8, paint(INK), START + TRACK * SCALE + 0.52, 0.3), ...[-0.24, 0.24].map((z) => prop(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 28).rotateZ(Math.PI / 2), metal(BRASS), START + TRACK * SCALE + 0.41, DECK + 0.25, z)),
    );
    const at = (x: number) => START + x * SCALE;
    const moves = ({ x, v, a }: { x: number; v: number; a: number }) => [
      ...(v > 0.05 ? [arrow('velocity', at(x), DECK + 0.62, 0.15 + v * 0.28, 0)] : []),
      ...(Math.abs(a) > 0.1 ? [arrow('acceleration', at(x), DECK + 0.28, a * 0.26, 0)] : []),
    ];
    const all = { left: -4.5, right: 4.9, bottom: -0.65, top: 4.7 };
    return {
      bounds: all,
      trail: [tram],
      draw({ t, x }, { pickup, fade }) {
        tram.position.x = at(x);
        board.group.visible = true;
        board.draw((plot) => {
          const { time } = stops(pickup, fade);
          const curve = (to: number) => Array.from({ length: 121 }, (_, i): [number, number] => { const s = (i / 120) * to; return [s, speedAt(pickup, fade, s)]; }).filter(([s, v]) => s <= 6 && v <= 5.2);
          if (t > 0) plot.area(curve(t), '#ffd2c6');
          plot.curve(curve(time), '#c9cadb', { width: 6 });
          if (t > 0) plot.curve(curve(t), COBALT);
          const v = speedAt(pickup, fade, t);
          if (t <= 6 && v <= 5.2) plot.dot(t, Math.max(0, v));
        });
      },
      readouts: ({ x, v }) => [
        { label: 'Speed', value: `${v.toFixed(2)} m/s`, amount: v / 5 },
        { label: 'Distance', value: `${x.toFixed(2)} m`, amount: x / TRACK },
      ],
      forces: moves,
      views: {
        cart: (state) => {
          // Up close the graph would only be a corner behind the title.
          board.group.visible = false;
          return { focus: around(at(state.x) + 0.5, 0.65, 1.9, 1.7), forces: moves(state) };
        },
        graph: () => ({ focus: board.frame, forces: [] }),
        whole: (state) => ({ focus: { ...all, bottom: 0, center: true }, forces: moves(state) }),
      },
    };
  },
});
