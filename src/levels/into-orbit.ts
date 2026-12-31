import * as THREE from 'three';
import { block, disc, flat, painted, Sheet, table, Trace, v } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, post, prop } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near, record } from './kit.ts';
import type { Step } from './types.ts';

/** Earth's radius in km, and its GM in km³/s². */
export const EARTH_RADIUS = 6371;
const GM = 398600;
const HOUR = 3600;
/** The globe's radius in the scene, and its center. */
const GLOBE = 0.85;
const SCALE = GLOBE / EARTH_RADIUS;
const MIDDLE = { x: -1.05, y: 2.5 };
/** The night sky behind it. Anything that crosses the edge is out of sight. */
const SKY = { left: -3.9, right: 3.9, bottom: 0.4, top: 4.6 };
const SHOW = { height: 2000, speed: 7.8 };

/** Speeds in km/s at a height in km above the ground. */
export const circles = (height: number) => Math.sqrt(GM / (EARTH_RADIUS + height));
export const escapes = (height: number) => Math.SQRT2 * circles(height);
/** Hours for one trip around a circle at this height. */
export const lap = (height: number) => (2 * Math.PI * (EARTH_RADIUS + height)) / circles(height) / HOUR;

const first: Step = {
  title: 'It’s falling all the time',
  text: 'Only gravity acts on the satellite, and it always points at the center of the planet. The satellite falls toward it, but moves sideways fast enough to keep missing.',
  sheet: ['gravity'],
  view: 'near',
  values: SHOW,
  at: 0.12,
  scrub: 'Move the satellite',
  ask: {
    question: 'The satellite has no engine. What keeps it moving?',
    choices: ['Nothing has to. There’s nothing to stop it', 'Gravity pushes it along', 'The rocket’s push is still in it'],
    right: 0,
    because: 'There’s no air up there to slow it down. Gravity only bends the path and trades speed for height and back.',
  },
};

const swing: Step = {
  title: 'Fast when close, slow when far',
  text: 'Climbing trades kinetic energy for potential energy, so it slows. It also sweeps out equal areas in equal times: a long thin slice far away, a short wide one up close.',
  sheet: ['orbitMomentum'],
  math: ['L = mvr', 'r_1 v_1 = r_2 v_2  "at the two ends"'],
  view: 'whole',
  values: SHOW,
  at: 0.5,
  scrub: 'Move the satellite',
};

export default defineLevel({
  id: 'into-orbit',
  title: 'Into orbit',
  brief: 'A rocket lets go of a satellite above the Earth, moving straight sideways. Pick the height and speed, and see where it goes.',
  verb: 'Launch',
  overlayLabel: 'Force arrows',
  every: 0.05,
  span: (hours) => `${Math.round(hours * 60)} minutes`,
  pace: 0.42,
  controls: {
    height: { label: 'Height', symbol: 'h', unit: 'km', min: 1000, max: 6000, step: 500, start: 2000 },
    speed: { label: 'Speed', symbol: 'v', unit: 'km/s', min: 3, max: 11, step: 0.05, start: 5 },
  },
  goals: [
    { id: 'around', text: 'Get all the way around the Earth' },
    { id: 'circle', text: 'Fly in a perfect circle' },
    { id: 'escape', text: 'Leave for good, with no more speed than you need' },
  ],
  steps: {
    default: [
      first,
      {
        title: 'The speed for a circle',
        text: 'On a circle, gravity has to be exactly the force that keeps something turning. The satellite’s own mass is on both sides, so it cancels.',
        sheet: ['centripetal'],
        math: '{GMm}/r^2 = {mv^2}/r  "so"  v = sqrt{{GM}/r}',
        view: 'near',
        values: { height: 2000, speed: 6.9 },
        at: 0.2,
      },
      {
        title: 'Farther out is slower',
        text: 'Here *r* is measured from the center of the Earth, not from the ground. A higher circle is longer and slower, so a lap takes much more time.',
        math: ['v = {2πr}/T', 'T^2 = {4π^2}/{GM} r^3'],
        view: 'whole',
        values: { height: 6000, speed: 5.7 },
        at: 0.4,
        scrub: 'Move the satellite',
      },
      swing,
      {
        title: 'Leaving for good',
        text: 'Give it enough kinetic energy to pay off all the potential energy, and it never comes back. That takes √2 times the speed for a circle.',
        sheet: ['gravityEnergy', 'kinetic'],
        math: '1/2 mv^2 = {GMm}/r  "so"  v = sqrt{{2GM}/r}',
        view: 'whole',
        values: { height: 2000, speed: 9.8 },
        at: 0.6,
      },
    ],
    'physics-c-mechanics': [
      first,
      {
        title: 'Circles come from the second law',
        text: 'Set gravity equal to mass times centripetal acceleration. The satellite’s mass cancels, and the speed depends only on *r*, measured from the center of the Earth.',
        sheet: ['centripetal'],
        math: '{GMm}/r^2 = {mv^2}/r  "so"  v = sqrt{{GM}/r}',
        view: 'near',
        values: { height: 2000, speed: 6.9 },
        at: 0.2,
      },
      {
        title: 'Gravity fades, so integrate',
        text: 'High up, *mgh* no longer works because the force changes on the way. Add up force times distance from *r* out to forever to get the energy it takes to leave.',
        sheet: ['potentialIntegral', 'gravityEnergy'],
        math: '∫_r^∞ {GMm}/x^2 dx = {GMm}/r',
        view: 'near',
        values: { height: 2000, speed: 9.8 },
        at: 0.35,
      },
      {
        title: 'Escape',
        text: 'If the kinetic energy covers that whole integral, the total energy is zero or more and it never turns back. Below that, the orbit is always a closed ellipse.',
        sheet: ['kinetic'],
        math: 'E = 1/2 mv^2 - {GMm}/r ≥ 0',
        view: 'whole',
        values: { height: 2000, speed: 9.8 },
        at: 0.6,
      },
      {
        title: 'Equal areas in equal times',
        text: 'Gravity points at the center, so it makes no torque about it and *L* can’t change. The area swept each second is *L*/2*m*, which means it can’t change either.',
        sheet: ['angularImpulse', 'angularMomentum'],
        math: '{dA}/{dt} = 1/2 r^2 {dθ}/{dt} = L/{2m}',
        view: 'whole',
        values: SHOW,
        at: 0.5,
        scrub: 'Move the satellite',
      },
    ],
  },
  plan({ height, speed }) {
    const r0 = EARTH_RADIUS + height;
    const gm = GM * HOUR * HOUR;
    // Starts on the left, moving up. Distances in km from the center of the Earth, times in hours.
    const start = { x: -r0, y: 0, vx: 0, vy: speed * HOUR, swept: 0, high: r0, low: r0 };
    let ending = 'round' as 'hit' | 'gone' | 'round';
    const run = record(start, (s, dt) => {
      const before = Math.atan2(s.y, s.x);
      let r3 = Math.hypot(s.x, s.y) ** 3;
      s.vx -= ((gm * s.x) / r3) * (dt / 2);
      s.vy -= ((gm * s.y) / r3) * (dt / 2);
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const r = Math.hypot(s.x, s.y);
      r3 = r ** 3;
      s.vx -= ((gm * s.x) / r3) * (dt / 2);
      s.vy -= ((gm * s.y) / r3) * (dt / 2);
      let turned = before - Math.atan2(s.y, s.x);
      if (turned < -Math.PI) turned += 2 * Math.PI;
      s.swept += turned;
      s.high = Math.max(s.high, r);
      s.low = Math.min(s.low, r);
      if (r <= EARTH_RADIUS) ending = 'hit';
      const [px, py] = [MIDDLE.x + s.x * SCALE, MIDDLE.y + s.y * SCALE];
      if (px < SKY.left + 0.1 || px > SKY.right - 0.1 || py < SKY.bottom + 0.1 || py > SKY.top - 0.1) ending = 'gone';
      return ending === 'round' && s.swept < 2 * Math.PI;
    }, 12);
    const free = speed >= escapes(height) - 1e-9;
    const round = ending === 'round';
    const circle = round && near(speed / circles(height), 1, 0.01);
    const up = (r: number) => `${(Math.round((r - EARTH_RADIUS) / 100) * 100).toLocaleString('en-US')} km`;
    const minutes = run.time * 60;
    return {
      time: run.time,
      at: (t) => ({ ...run.at(t), t, was: run.at }),
      sounds: [{ at: 0, play: 'whoosh', last: Math.min(run.time, 0.35) }, ...(ending === 'hit' ? [{ at: run.time, play: 'thud' as const }] : round ? [{ at: run.time, play: 'ping' as const }] : [])],
      result: {
        headline: ending === 'hit' ? `Hit the ground after ${minutes.toFixed(0)} minutes` : circle ? `A circle, once every ${run.time.toFixed(1)} hours` : round ? `Around in ${run.time.toFixed(1)} hours, between ${up(run.end.low)} and ${up(run.end.high)} up` : free ? 'Gone for good' : 'Out of sight, but it will come back',
        met: met({ around: round, circle, escape: free && speed <= escapes(height) + 0.1 }),
      },
    };
  },
  rig(stage) {
    table(stage, -4.3, 4.3, { light: 3.5, height: 3.2 });
    const [wide, tall] = [SKY.right - SKY.left, SKY.top - SKY.bottom];
    const [cx, cy] = [(SKY.left + SKY.right) / 2, (SKY.bottom + SKY.top) / 2];
    const sky = new Sheet(wide, tall);
    sky.mesh.position.set(cx, cy, -0.95);
    sky.draw('stars', (pen, w, h) => {
      pen.fillStyle = '#17143a';
      pen.fillRect(0, 0, w, h);
      pen.fillStyle = CHALK;
      for (let i = 0; i < 90; i++) {
        pen.globalAlpha = 0.25 + 0.55 * ((i * 0.381966) % 1);
        pen.beginPath();
        pen.arc(((i * 0.754878) % 1) * w, ((i * 0.56984) % 1) * h, 1.2 + 2 * ((i * 0.236) % 1), 0, Math.PI * 2);
        pen.fill();
      }
    });
    const earth = new THREE.Group();
    earth.position.set(MIDDLE.x, MIDDLE.y, 0);
    const land = paint('#58b368', 0.6);
    // Round patches of land, sunk in so only a shallow cap shows.
    const patches: [number, number, number][] = [[0.5, 0.5, 0.5], [-0.55, 0.2, 0.42], [-0.35, -0.55, 0.36], [0.42, -0.3, 0.44], [0.05, 0.92, 0.3], [2.4, 0.2, 0.55], [3.4, -0.4, 0.45], [0.02, 0.1, 0.22]];
    earth.add(prop(new THREE.SphereGeometry(GLOBE - 0.012, 64, 44), paint('#2f7fe0', 0.35)));
    for (const [turn, lift, size] of patches) {
      const cap = prop(new THREE.SphereGeometry(GLOBE, 36, 12, 0, Math.PI * 2, 0, size), land);
      cap.rotation.set(Math.PI / 2 - lift, 0, 0);
      const spin = new THREE.Group();
      spin.rotation.y = turn;
      spin.add(cap);
      earth.add(spin);
    }
    const craft = painted([
      [new THREE.BoxGeometry(0.15, 0.17, 0.15), BRASS],
      [new THREE.BoxGeometry(0.2, 0.012, 0.13).translate(-0.2, 0, 0), '#6d8bff'],
      [new THREE.BoxGeometry(0.2, 0.012, 0.13).translate(0.2, 0, 0), '#6d8bff'],
      [new THREE.ConeGeometry(0.06, 0.06, 28).rotateX(Math.PI).translate(0, 0.11, 0), CHALK],
    ]);
    const path = new Trace(0.016, flat(CHALK, 0.85));
    const ring = new Trace(0.008, flat('#8f8bd6', 0.8));
    stage.props.add(
      block(wide + 0.16, tall + 0.16, 0.1, paint(INK), cx, cy, -1.01), sky.mesh, earth, craft, path.mesh, ring.mesh,
      post(MIDDLE.x, -0.55, 0, MIDDLE.y - 0.4, 0.05, metal(BRASS)), prop(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 24).rotateX(Math.PI / 2), metal(BRASS), MIDDLE.x, MIDDLE.y - 0.45, -0.4), disc(0.42, 0.09, paint(INK), MIDDLE.x, 0.045, -0.55),
      ...[-1, 1].map((side) => block(0.12, 0.5, 0.3, paint(INK), cx + side * 3, 0.15, -1.01)),
    );
    const at = (x: number, y: number) => v(MIDDLE.x + x * SCALE, MIDDLE.y + y * SCALE);
    const acts = ({ x, y, vx, vy }: { x: number; y: number; vx: number; vy: number }) => {
      const [r, here] = [Math.hypot(x, y), at(x, y)];
      const pull = Math.min(0.95, Math.max(0.16, 0.95 * (EARTH_RADIUS / r) ** 2));
      const fast = 0.115 / HOUR;
      return [arrow('gravity', here.x, here.y, (-x / r) * pull, (-y / r) * pull, 'F_g'), arrow('velocity', here.x, here.y, vx * fast, vy * fast)];
    };
    const all = { left: -4.15, right: 4.15, bottom: -0.65, top: 5.05 };
    return {
      bounds: all,
      trail: [craft],
      line: false,
      drag: ({ x, y }) => ({ height: Math.hypot(x - MIDDLE.x, y - MIDDLE.y) / SCALE - EARTH_RADIUS }),
      draw({ x, y, vx, vy, t, was }, { height }) {
        craft.position.copy(at(x, y));
        craft.rotation.z = Math.atan2(vy, vx) - Math.PI / 2;
        // The circle at this height, to compare with.
        const r = EARTH_RADIUS + height;
        ring.draw(Array.from({ length: 97 }, (_, i) => at(r * Math.cos((i / 96) * 2 * Math.PI), r * Math.sin((i / 96) * 2 * Math.PI)).setZ(-0.2)));
        path.draw(t > 0 ? Array.from({ length: 121 }, (_, i) => { const then = was((i / 120) * t); return at(then.x, then.y).setZ(-0.05); }) : []);
      },
      readouts: ({ x, y, vx, vy }) => {
        const [up, fast] = [Math.max(0, Math.hypot(x, y) - EARTH_RADIUS), Math.hypot(vx, vy) / HOUR];
        return [
          { label: 'Height now', value: `${(Math.round(up / 10) * 10).toLocaleString('en-US')} km`, amount: Math.min(1, up / 20000) },
          { label: 'Speed now', value: `${fast.toFixed(1)} km/s`, amount: fast / 12 },
        ];
      },
      forces: acts,
      views: {
        near: (state) => {
          const here = at(state.x, state.y);
          return { focus: around((here.x + MIDDLE.x) / 2, (here.y + MIDDLE.y) / 2, 3), forces: acts(state) };
        },
        whole: (state) => ({ focus: { ...all, bottom: 0.2, center: true }, forces: acts(state) }),
      },
    };
  },
});
