import { block, cart, COBALT, flag, table, Tag, TOMATO } from '../stage/parts.ts';
import { BRASS, metal } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

const MASS = 2;
const HALF = 0.3;
const HIT = 3.6;
const END = 9.4;
const SHOW = { target: 2, bounce: 1, speed: 2 };

/** Speeds after two carts meet, the second one starting at rest. */
export function collide(m1: number, m2: number, speed: number, bounce: number) {
  return { v1: ((m1 - bounce * m2) * speed) / (m1 + m2), v2: ((1 + bounce) * m1 * speed) / (m1 + m2) };
}

export default defineLevel({
  id: 'dead-stop',
  title: 'Dead stop',
  brief: 'The red cart is 2 kg and rolls into the blue one. Choose the blue cart so red stops dead when they hit.',
  verb: 'Roll',
  overlayLabel: 'Momentum arrows',
  every: 0.5,
  controls: {
    target: { label: 'Blue’s mass', symbol: 'm₂', unit: 'kg', min: 0.5, max: 6, step: 0.1, start: 4 },
    bounce: { label: 'Bounciness', symbol: 'e', unit: '', min: 0, max: 1, step: 0.05, start: 1 },
    speed: { label: 'Red’s speed', symbol: 'v', unit: 'm/s', min: 1, max: 4, step: 0.1, start: 2 },
  },
  goals: [
    { id: 'stop', text: 'Stop the red cart dead' },
    { id: 'soft', text: 'Stop it with a bounciness of 0.6 or less' },
    { id: 'stick', text: 'Make the carts leave stuck together' },
  ],
  steps: {
    default: [
      {
        title: 'Before: all the momentum is red’s',
        text: 'Momentum is mass times velocity. Blue is at rest, so it has none. Whatever happens in the crash, the total stays what it is now.',
        sheet: ['momentum'],
        math: 'p_"total" = m_1 v + 0',
        view: 'before',
        values: SHOW,
        at: 0.15,
        ask: {
          question: 'If red stops dead, who has the momentum afterward?',
          choices: ['Nobody, it’s used up', 'Blue has all of it', 'They share it'],
          right: 1,
          because: 'Nothing outside pushes on the pair, so the total can’t change. Red’s share is zero, so blue has the lot.',
        },
      },
      {
        title: 'During: equal and opposite',
        text: 'While they touch, each cart pushes the other just as hard, for just as long. What red loses, blue gains.',
        sheet: ['impulse'],
        math: 'Δp_"red" = -Δp_"blue"',
        view: 'hit',
        values: SHOW,
        at: 'hit',
      },
      {
        title: 'After: a perfect swap',
        text: 'With equal masses and a perfect bounce, red’s motion moves across to blue completely.',
        sheet: ['kinetic'],
        math: ['m_1 v = m_2 v_2', '1/2 m_1 v^2 = 1/2 m_2 v_2^2'],
        view: 'after',
        values: SHOW,
        at: 0.8,
        scrub: 'Move the clock',
      },
      {
        title: 'A dull bounce needs a heavier target',
        text: 'Bounciness compares how fast they separate with how fast they came together. With *e* = 0.5, blue leaves at half the speed, so it needs twice the mass to carry the same momentum.',
        math: ['v_2 = ev', 'm_2 = m_1/e'],
        view: 'after',
        values: { target: 4, bounce: 0.5, speed: 2 },
        at: 0.8,
      },
      {
        title: 'Heavier than that, and red comes back',
        text: 'A heavy target pushes back for longer than it takes to stop red, so red rebounds. A light one can’t stop it at all.',
        math: 'v_1 = {m_1 - em_2}/{m_1 + m_2} v',
        view: 'after',
        values: { target: 6, bounce: 1, speed: 2 },
        at: 0.8,
      },
    ],
  },
  plan({ target, bounce, speed }) {
    const { v1, v2 } = collide(MASS, target, speed, bounce);
    const hit = (HIT - 0.6) / speed;
    const leave = Math.min(3.2, (END - HIT - 1.2) / Math.max(v2, 0.01), v1 < 0 ? (HIT - 0.4) / -v1 : Infinity);
    const stop = near(v1 / speed, 0, 0.015);
    return {
      time: hit + leave,
      marks: { hit },
      at: (t) => ({ t, red: t < hit ? 0.6 + speed * t : HIT + v1 * (t - hit), blue: HIT + (t < hit ? 0 : v2 * (t - hit)), v1: t < hit ? speed : v1, v2: t < hit ? 0 : v2 }),
      sounds: [{ at: hit, play: bounce ? 'clack' : 'thud', loud: 0.3 + speed / 6 }],
      result: {
        headline: stop ? 'Red stopped dead' : bounce === 0 ? `Stuck together at ${v2.toFixed(2)} m/s` : v1 > 0 ? `Red kept going at ${v1.toFixed(2)} m/s` : `Red bounced back at ${(-v1).toFixed(2)} m/s`,
        met: met({ stop, soft: stop && bounce <= 0.6 + 1e-6, stick: bounce === 0 }),
      },
    };
  },
  rig(stage) {
    table(stage, -0.9, 10.2, { light: 9.3 });
    const [red, blue] = [cart(TOMATO, 0.6), cart(COBALT, 0.6)];
    const loads = [block(0.42, 0.26, 0.36, metal(BRASS)), block(0.42, 0.26, 0.36, metal(BRASS))];
    const tags = [new Tag(0.26), new Tag(0.26)];
    stage.props.add(red, blue, ...loads, ...tags.map((tag) => tag.mesh), flag(HIT, 1.3, BRASS, -0.7));
    const momentum = (state: { red: number; blue: number; v1: number; v2: number }, target: number, y = 1.35) => [
      arrow('momentum', state.red - HALF, y, MASS * state.v1 * 0.28, 0, 'p₁'),
      arrow('momentum', state.blue + HALF, y, target * state.v2 * 0.28, 0, 'p₂'),
    ];
    return {
      trail: [red, blue],
      bounds: { left: -0.8, right: 10, bottom: -0.75, top: 3 },
      draw(state, { target }) {
        red.position.x = state.red - HALF;
        blue.position.x = state.blue + HALF;
        [[red, MASS], [blue, target]].forEach((pair, i) => {
          const [one, mass] = pair as [typeof red, number];
          const size = Math.cbrt(mass / 2);
          loads[i]!.scale.set(1, size ** 3, 1);
          loads[i]!.position.set(one.position.x, 0.4 + 0.13 * size ** 3, 0);
          tags[i]!.at(one.position.x, 0.6 + 0.26 * size ** 3, 0.1).text = `${mass.toFixed(1)} kg`;
        });
      },
      readouts: (state, { target }) => [
        { label: 'Red’s momentum', value: `${(MASS * state.v1).toFixed(1).replace('-', '−')} kg·m/s`, amount: (MASS * state.v1) / 16, signed: true },
        { label: 'Blue’s momentum', value: `${(target * state.v2).toFixed(1)} kg·m/s`, amount: (target * state.v2) / 16, signed: true },
      ],
      forces: (state, { target }) => momentum(state, target, 1.9),
      views: {
        before: (state, { target }) => ({ focus: { left: state.red - 1.4, right: HIT + 1.6, bottom: -0.6, top: 2.2, center: true }, forces: momentum(state, target) }),
        hit: () => ({ focus: around(HIT, 0.5, 2.4), forces: [arrow('push', HIT, 0.25, -0.8, 0, 'F on red'), arrow('push', HIT, 0.25, 0.8, 0, 'F on blue')] }),
        after: (state, { target }) => ({ focus: { left: 0, right: 10, bottom: -0.8, top: 2.8, center: true }, forces: momentum(state, target, 1.9) }),
      },
    };
  },
});
