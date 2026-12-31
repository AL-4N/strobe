import * as THREE from 'three';
import { G } from '../physics/constants.ts';
import { block, Board, COBALT, disc, table, TOMATO } from '../stage/parts.ts';
import { BRASS, CHALK, metal, paint, post, prop, turned } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met } from './kit.ts';

const EGG = 0.06;
const WEIGHT = EGG * G;
const BREAKS = 25;
const PAD = 1.15;
/** Half the egg's height as drawn. */
const TALL = 0.18;
const SHOW = { height: 3, give: 0.2 };

/** Average push needed to stop something that fell `height` within a distance `give`. */
export const stoppingForce = (weight: number, height: number, give: number) => weight * (1 + height / give);

export default defineLevel({
  id: 'soft-landing',
  title: 'Soft landing',
  brief: 'An eggshell cracks at 25 newtons. Set how far the cushion sinks, and bring the egg down whole.',
  verb: 'Drop',
  overlayLabel: 'Force arrows',
  pace: 0.5,
  controls: {
    height: { label: 'Drop height', symbol: 'h', unit: 'm', min: 0.5, max: 3, step: 0.1, start: 2 },
    give: { label: 'Cushion sinks', symbol: 'd', unit: 'm', min: 0.01, max: 1, step: 0.01, start: 0.02 },
  },
  goals: [
    { id: 'whole', text: 'Catch the egg in one piece' },
    { id: 'high', text: 'Catch it from 3 meters' },
    { id: 'gentle', text: 'From 2 m or more, never push harder than 5 times its weight' },
  ],
  steps: {
    default: [
      {
        title: 'Falling: only gravity',
        text: 'On the way down the egg picks up speed and momentum. How much depends on the drop height and nothing else.',
        sheet: ['velocitySquared'],
        math: 'v = sqrt{2gh}',
        view: 'egg',
        values: SHOW,
        at: 'middle',
        scrub: 'Move the egg',
      },
      {
        title: 'Stopping: the cushion pushes back',
        text: 'Now there are two forces. The cushion has to beat gravity and take away all the momentum as well.',
        sheet: ['newton'],
        math: 'F_"net" = F - mg',
        view: 'egg',
        values: SHOW,
        at: 'catch',
        ask: {
          question: 'A soft landing and a hard one from the same height. Which takes away more momentum?',
          choices: ['The hard one', 'The soft one', 'They’re equal'],
          right: 2,
          because: 'Same speed coming in, stopped at the end, so the change is the same. Only the time differs.',
        },
      },
      {
        title: 'Same area, different shape',
        text: 'The change in momentum is force times time, which is the area on the graph. Stretch the time out and the force has to shrink.',
        sheet: ['impulse'],
        math: '(F - mg) Δt = mv',
        view: 'graph',
        values: SHOW,
        at: 1,
      },
      {
        title: 'Squeeze the time and the force spikes',
        text: 'Here the cushion gives only 5 cm. The area is about the same, so the push has to be much taller. This egg doesn’t make it.',
        math: 'F = mg + {mv}/{Δt}',
        view: 'graph',
        values: { height: 3, give: 0.05 },
        at: 1,
      },
      {
        title: 'The ratio that matters',
        text: 'Compare how far it falls with how far it sinks. To stay under 5 times its weight, the cushion has to sink at least a quarter of the drop.',
        sheet: ['work'],
        math: ['mg(h + d) = Fd', 'F = mg(1 + h/d)'],
        view: 'whole',
        values: { height: 2, give: 0.5 },
        at: 1,
        scrub: 'Move the egg',
      },
    ],
  },
  plan({ height, give }) {
    const speed = Math.sqrt(2 * G * height);
    const fall = speed / G;
    const slow = (speed * speed) / (2 * give);
    const stop = speed / slow;
    const force = stoppingForce(WEIGHT, height, give);
    const whole = force <= BREAKS;
    return {
      time: fall + stop + 0.35,
      marks: { middle: fall * 0.7, catch: fall + stop * 0.4 },
      at(t) {
        if (t < fall) return { t, y: height - 0.5 * G * t * t, v: G * t, push: 0, broken: false, since: 0 };
        const s = Math.min(stop, t - fall);
        return { t, y: -(speed * s - 0.5 * slow * s * s), v: speed - slow * s, push: s < stop ? force : WEIGHT, broken: !whole && s > stop * 0.3, since: s };
      },
      sounds: whole ? [{ at: fall, play: 'thud', loud: 0.45 }] : [{ at: fall + stop * 0.3, play: 'crack' }],
      result: {
        headline: whole ? `Safe, with a push of ${force.toFixed(1)} N` : `Cracked at ${force.toFixed(0)} N`,
        met: met({ whole, high: whole && height >= 3 - 1e-6, gentle: whole && height >= 2 - 1e-6 && force <= 5 * WEIGHT + 1e-9 }),
      },
    };
  },
  rig(stage) {
    table(stage, -1.9, 7.6, { light: 6.9, height: 3.3 });
    const profile = Array.from({ length: 25 }, (_, i): [number, number] => {
      const a = (i / 24) * Math.PI;
      return [0.74 * TALL * Math.sin(a) * (1 + 0.13 * Math.cos(a)), TALL - TALL * Math.cos(a)];
    });
    const shell = paint('#fbeedb', 0.4);
    const egg = turned(profile, shell);
    const cracked = new THREE.Group();
    const half = paint('#fbeedb', 0.4);
    half.side = THREE.DoubleSide;
    const [low, high] = [turned(profile.slice(0, 13), half), turned(profile.slice(12), half)];
    // Laid out for an egg 0.54 tall, then scaled to match this one.
    for (const part of [low, high]) part.scale.setScalar(0.27 / TALL);
    low.position.set(-0.24, 0.02, 0.1);
    low.rotation.z = 0.5;
    high.position.set(0.34, 0.1, 0);
    high.rotation.z = -1.7;
    const white = disc(0.42, 0.03, paint(CHALK, 0.2), 0, 0.02, 0.05);
    const yolk = prop(new THREE.SphereGeometry(0.15, 32, 20), paint('#f7b32b', 0.15), 0.02, 0.05, 0.1);
    yolk.scale.y = 0.55;
    cracked.add(low, high, white, yolk);
    cracked.scale.setScalar(TALL / 0.27);
    const cushion = block(1.5, 1, 1.4, paint(COBALT, 0.95));
    const frame = [-0.95, 0.95].map((x) => post(x, -0.75, 0, PAD + 3.1, 0.03, metal(BRASS)));
    const line = block(1.9, 0.03, 0.03, metal(BRASS), 0, 0, -0.75);
    const board = new Board({ at: [4.6, 2.35], size: [4.4, 2.9], x: { from: 0, to: 0.4, label: 'time (s)', every: 0.1 }, y: { from: 0, to: 40, label: 'push (N)', every: 10 } });
    stage.props.add(egg, cracked, cushion, ...frame, line, board.group);
    const pushes = (y: number, push: number, unit: number) => {
      const center = PAD + y + TALL;
      return [arrow('gravity', 0, center, 0, -unit), arrow('push', 0, center, 0, Math.min(1.5, (push / WEIGHT) * unit * 0.25))];
    };
    const all = { left: -1.8, right: 7.4, bottom: -0.7, top: 4.9 };
    return {
      trail: [egg],
      bounds: all,
      draw({ y, broken, since, push }, { height, give }) {
        const top = PAD + Math.min(0, y);
        egg.position.y = cracked.position.y = PAD + y;
        egg.visible = !broken;
        cracked.visible = broken;
        cushion.scale.y = top;
        cushion.position.y = top / 2;
        line.position.y = PAD + height;
        const stop = Math.sqrt((2 * height) / G) * (give / height) * 2;
        board.draw((plot) => {
          const force = stoppingForce(WEIGHT, height, give);
          plot.curve([[0, BREAKS], [0.4, BREAKS]], TOMATO, { dash: true, width: 7 });
          plot.text('cracks here', 0.3, BREAKS + 2.6, TOMATO);
          const seen = push > 0 ? Math.min(since, stop) : 0;
          if (seen > 0) plot.area([[0, Math.min(40, force)], [seen, Math.min(40, force)]], 'rgb(60 95 216 / 0.45)');
          if (seen > 0) plot.curve([[0, 0], [0, Math.min(40, force)], [seen, Math.min(40, force)], ...(seen >= stop ? [[seen, 0] as [number, number]] : [])], COBALT);
        });
      },
      readouts: ({ v }, { height, give }) => [
        { label: 'Speed', value: `${v.toFixed(1)} m/s`, amount: v / 8 },
        { label: 'Time to stop', value: `${((2000 * give) / Math.sqrt(2 * G * height)).toFixed(0)} ms`, amount: (2 * give) / Math.sqrt(2 * G * height) / 0.4 },
      ],
      forces: ({ y, push }) => pushes(y, push, 0.5),
      drag: ({ y }) => (y > PAD ? { height: y - PAD } : { give: PAD - y }),
      views: {
        egg: ({ y, push }) => ({ focus: around(0, PAD + y + 0.3, 2.3), forces: pushes(y, push, 0.5) }),
        graph: () => ({ focus: board.frame, forces: [] }),
        whole: ({ y }, { height, give }) => ({
          focus: { ...all, center: true },
          forces: [arrow('length', -1.3, PAD + height, 0, -height, 'h'), arrow('length', 1.25, PAD, 0, -give, 'd'), ...(y > 0 ? [] : [])],
        }),
      },
    };
  },
});
