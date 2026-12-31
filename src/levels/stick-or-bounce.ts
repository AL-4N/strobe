import * as THREE from 'three';
import { G } from '../physics/constants.ts';
import { ball, block, COBALT, disc, table, Tag, TOMATO } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, post, prop } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, record } from './kit.ts';

const BALL = 0.5;
const RADIUS = 0.17;
const [WIDE, TALL, HEAVY] = [0.4, 1.6, 7.4];
const HIT = 1.4;
const INERTIA = (HEAVY * (WIDE ** 2 + TALL ** 2)) / 3;
const START = -3.6;
const SHOW = { speed: 4, bounce: 0.8 };

/** Smallest impulse at the ball's height that carries the block past its tipping point. */
export const TIPS = Math.sqrt(INERTIA * HEAVY * G * (Math.hypot(WIDE, TALL) - TALL)) / HIT;
export const impulse = (speed: number, bounce: number) => BALL * speed * (1 + bounce);

export default defineLevel({
  id: 'stick-or-bounce',
  title: 'Stick or bounce',
  brief: 'Roll the ball along the rail and knock the block over. You choose its speed and how bouncy it is.',
  verb: 'Roll',
  overlayLabel: 'Momentum arrows',
  controls: {
    speed: { label: 'Ball speed', symbol: 'v', unit: 'm/s', min: 1, max: 8, step: 0.1, start: 4 },
    bounce: { label: 'Bounciness', symbol: 'e', unit: '', min: 0, max: 0.9, step: 0.05, start: 0.2 },
  },
  goals: [
    { id: 'over', text: 'Knock the block over' },
    { id: 'slow', text: 'Knock it over at 4.5 m/s or less' },
    { id: 'stick', text: 'Knock it over with a ball that doesn’t bounce at all' },
  ],
  steps: {
    default: [
      {
        title: 'Momentum on the way in',
        text: 'The ball carries *mv* toward the block. What matters for the block is how much that changes.',
        sheet: ['momentum'],
        math: 'Δp = mv_"after" - mv_"before"',
        view: 'ball',
        values: SHOW,
        at: 'near',
        ask: {
          question: 'Same ball, same speed. Which hits the block harder: one that sticks or one that bounces?',
          choices: ['Sticks', 'Bounces', 'No difference'],
          right: 1,
          because: 'Sticking only has to stop the ball. Bouncing has to stop it and then throw it back.',
        },
      },
      {
        title: 'The hit',
        text: 'The ball and the block push on each other equally hard. The block’s push turns the ball around, and the ball’s push goes into tipping the block.',
        sheet: ['netForce'],
        math: 'F_"on block" = -F_"on ball"',
        view: 'hit',
        values: SHOW,
        at: 'hit',
      },
      {
        title: 'Turning around counts extra',
        text: 'The ball goes from *mv* one way to *emv* the other way. The change is the sum of the two. A perfect bounce would give twice the impulse of a ball that sticks.',
        sheet: ['impulse'],
        math: 'J = mv - (-emv) = mv(1 + e)',
        view: 'ball',
        values: SHOW,
        at: 'away',
      },
      {
        title: 'Tipping past the edge',
        text: 'The hit lands at height *y* and spins the block about its far corner. Gravity pulls it back until its center passes over that corner, and pulls it down after that. It takes 3.5 N·s to get it there.',
        sheet: ['spinEnergy', 'height'],
        math: ['Jy = Iω', '1/2 Iω^2 = MgΔy'],
        view: 'block',
        values: SHOW,
        at: 'tip',
        scrub: 'Move the clock',
      },
    ],
  },
  plan({ speed, bounce }) {
    const hit = (-WIDE / 2 - RADIUS - START) / speed;
    const j = impulse(speed, bounce);
    const tilt = record(
      { angle: 0, spin: (j * HIT) / INERTIA },
      (state, dt) => {
        state.spin += ((-HEAVY * G * ((WIDE / 2) * Math.cos(state.angle) - (TALL / 2) * Math.sin(state.angle))) / INERTIA) * dt;
        state.angle += state.spin * dt;
        return state.angle > 0 && state.angle < Math.PI / 2;
      },
      6,
    );
    const over = tilt.end.angle > 1;
    if (over) tilt.end.angle = Math.PI / 2;
    const tail = Math.max(tilt.time, 0.8);
    return {
      time: hit + tail,
      marks: { near: hit * 0.75, hit, away: hit + 0.25, tip: hit + tilt.time * 0.28 },
      at: (t) => ({
        ball: t < hit ? START + speed * t : -WIDE / 2 - RADIUS - bounce * speed * (t - hit),
        v: t < hit ? speed : -bounce * speed,
        angle: t < hit ? 0 : Math.min(Math.PI / 2, Math.max(0, tilt.at(t - hit).angle)),
      }),
      sounds: [{ at: hit, play: bounce ? 'clack' : 'thud', loud: 0.4 + speed / 14 }, ...(tilt.time ? [{ at: hit + tilt.time, play: 'thud' as const, loud: over ? 1 : 0.35 }] : [])],
      result: {
        headline: over ? `Knocked it over with ${j.toFixed(1)} N·s` : `Only ${j.toFixed(1)} N·s, so it rocked back`,
        met: met({ over, slow: over && speed <= 4.5 + 1e-6, stick: over && bounce === 0 }),
      },
    };
  },
  rig(stage) {
    table(stage, -4.8, 3.2, { light: 2.6, height: 2.7 });
    const one = ball(RADIUS, paint(TOMATO, 0.2));
    const rail = [-0.1, 0.1].map((z) => prop(new THREE.CylinderGeometry(0.02, 0.02, 4.3, 16).rotateZ(Math.PI / 2), metal(BRASS), -2.4, HIT - 0.15, z));
    const stands = [-4.3, -2.4, -0.6].flatMap((x) => [post(x, 0, 0, HIT - 0.16, 0.035, paint(INK)), disc(0.18, 0.06, paint(INK), x, 0.03)]);
    // The block turns about its far bottom corner.
    const pivot = new THREE.Group();
    pivot.position.x = WIDE / 2;
    pivot.add(block(WIDE, TALL, 0.7, paint(COBALT), -WIDE / 2, TALL / 2), block(WIDE + 0.02, 0.1, 0.72, paint(CHALK), -WIDE / 2, HIT));
    const tag = new Tag(0.3);
    stage.props.add(one, ...rail, ...stands, pivot, tag.mesh);
    const momentum = (x: number, v: number) => arrow('momentum', x, HIT + 0.02, v * BALL * 0.42, 0);
    const middle = (angle: number) => {
      const r = Math.hypot(WIDE, TALL) / 2;
      const a = Math.PI - Math.atan2(TALL, WIDE) - angle;
      return { x: WIDE / 2 + r * Math.cos(a), y: r * Math.sin(a) };
    };
    return {
      trail: [one],
      bounds: { left: -4.7, right: 3, bottom: -0.7, top: 3 },
      draw({ ball: x, angle }, { bounce }) {
        one.position.set(Math.max(-4.4, x), HIT, 0);
        pivot.rotation.z = -angle;
        tag.at(-3.6, HIT + 0.55, 0).text = bounce === 0 ? 'putty' : `e = ${bounce.toFixed(2)}`;
      },
      readouts: ({ v }, { speed, bounce }) => [
        { label: 'Ball’s momentum', value: `${(BALL * v).toFixed(1).replace('-', '−')} kg·m/s`, amount: (BALL * v) / 4, signed: true },
        { label: 'Impulse on block', value: `${(v === speed ? 0 : impulse(speed, bounce)).toFixed(1)} N·s`, amount: v === speed ? 0 : impulse(speed, bounce) / 7.6 },
      ],
      forces: ({ ball: x, v }) => [momentum(x, v)],
      views: {
        ball: ({ ball: x, v }) => ({ focus: around(x + 0.2, HIT, 2.4), forces: [momentum(x, v)] }),
        hit: ({ ball: x }) => ({ focus: around(-0.3, HIT - 0.1, 2.4), forces: [arrow('push', x, HIT, -0.8, 0, 'F on ball'), arrow('push', -WIDE / 2, HIT, 0.8, 0, 'F on block')] }),
        block: ({ angle }) => {
          const { x, y } = middle(angle);
          return { focus: around(0.5, 0.9, 3), forces: [arrow('gravity', x, y, 0, -0.7), arrow('normal', WIDE / 2, 0, 0, 0.7)] };
        },
      },
    };
  },
});
