import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { FixedClock } from '../physics/clock.ts';
import { clamp, G, rad } from '../physics/constants.ts';
import { fall, type Body } from '../physics/projectile.ts';
import { push, slide, Track, type Rider } from '../physics/track.ts';
import { Arrows } from '../stage/arrows.ts';
import { BRASS, flash, INK, metal, paint, post, prop, ruler, sweep, wood, type Frame } from '../stage/props.ts';
import { sledWithRider } from '../stage/sled.ts';
import type { Stage } from '../stage/stage.ts';
import { poseOf } from '../stage/copies.ts';
import { Strobe } from '../stage/strobe.ts';
import { arrow } from './forces.ts';
import { around, record } from './kit.ts';
import type { Level, LevelScene, Look, Result, Step, Values, Cue } from './types.ts';

// Heights are measured from the sled's lowest point on the track. The loop's
// radius is the radius of the circle the sled's center follows.
const R = 1;
const SLOPE = rad(50);
const TOP = 4.2;
const EASE = 1.2;
const RUN_UP = 1.5;
const FLOOR_GAP = 0.5;
const BENCH_THICKNESS = 0.3;
const EXPOSURE = 0.2;
/** The track crosses itself, so it shifts sideways by this much either way. */
const SIDE_STEP = 0.23;
/** Arrow length in metres when the normal force equals the sled's weight. */
const PUSH_SCALE = 0.12;

const RAMP_DROP = TOP - EASE * (1 - Math.cos(SLOPE));
const START_X = -(RUN_UP + EASE * Math.sin(SLOPE) + RAMP_DROP / Math.tan(SLOPE));

export const track = new Track({ x: START_X, y: TOP, heading: -SLOPE }, [
  { length: RAMP_DROP / Math.sin(SLOPE), curvature: 0 },
  { length: EASE * SLOPE, curvature: 1 / EASE },
  { length: RUN_UP, curvature: 0 },
  { length: 2 * Math.PI * R, curvature: 1 / R },
  { length: 3.6, curvature: 0 },
]);
const LOOP_START = track.startOf(3);
const LOOP_END = track.startOf(4);
const BRAKE_START = LOOP_END + 1.1;
const BRAKE_LENGTH = 2;

export const releasePoint = (height: number) => (TOP - height) / Math.sin(SLOPE);

const height = { id: 'height', label: 'Release height', symbol: 'h', unit: 'm', min: 0.5, max: 4, step: 0.05, start: 1.8 };
const mass = { id: 'mass', label: 'Sled mass', symbol: 'm', unit: 'kg', min: 1, max: 4, step: 0.5, start: 1 };

export function judge(values: Values, madeIt: boolean) {
  if (!madeIt) return [];
  const met = ['around'];
  const lowest = values.height! <= 2.5 * R + height.step + 1e-6;
  if (lowest) met.push('lowest');
  if (lowest && values.mass! >= 3) met.push('heavy');
  return met;
}

// The lowest release that works, a hair high so the sled never leaves the track.
const EXACT = { height: 2.55, mass: 1 };
const ON_RAMP: Step = {
  title: 'Two forces on the ramp',
  text: 'Gravity pulls straight down. The track pushes square to its surface, so it can steer the sled but never speed it up or slow it down.',
  sheet: ['work'],
  math: 'W_"track" = 0',
  view: 'sled',
  values: EXACT,
  at: 0.2,
  ask: {
    question: 'There’s no friction. How many forces act on the sled?',
    choices: ['One', 'Two', 'Three'],
    right: 1,
    because: 'Gravity and the push from the track. There’s no “sliding force”: the slope just lets gravity pull the sled along it.',
  },
};
const BOTTOM: Step = {
  title: 'Pinned at the bottom',
  text: 'Entering the loop, the track pushes up with about six times the sled’s weight. It has to beat gravity and also bend the sled’s path upward.',
  sheet: ['centripetal'],
  math: 'F_N - mg = {mv^2}/R',
  view: 'sled',
  values: EXACT,
  at: 0.477,
};
const AROUND: Step = {
  title: 'The push fades on the way up',
  text: 'Slide the sled around the loop. As it climbs it slows down, and the track has to push less and less.',
  sheet: ['height', 'kinetic'],
  math: '1/2 mv^2 = mg(h - y)',
  view: 'loop',
  values: EXACT,
  at: 0.556,
  scrub: 'Move the sled',
};
const AT_TOP: Step = {
  title: 'Barely touching at the top',
  text: 'Here the track’s push is almost nothing. Gravity alone bends the path into the circle. Any slower and gravity would bend it too much, and the sled would drop away.',
  math: 'mg = {mv^2}/R  "so"  v^2 = gR',
  view: 'sled',
  values: EXACT,
  at: 0.703,
};
const HEIGHT: Step = {
  title: 'Paying for that speed',
  text: 'The loop is *2R* tall, but letting go from *2R* leaves no speed at the top. The extra half *R* pays for it. Mass is in every term, so it cancels.',
  math: ['mgh = mg(2R) + 1/2 mgR', 'h = 5/2 R'],
  view: 'all',
  values: EXACT,
  at: 0,
  scrub: 'Move the sled',
};
const SMALLEST: Step = {
  title: 'The push at every angle',
  text: 'Along the track only gravity’s tangential part does work, so *v dv = −g dy* and energy gives the speed anywhere. Measure *θ* from the bottom and the push depends on position alone.',
  sheet: ['height', 'kinetic'],
  math: 'F_N(θ) = mg({2h}/R - 2 + 3 cos θ)',
  view: 'loop',
  values: EXACT,
  at: 0.556,
  scrub: 'Move the sled',
};
const LETS_GO: Step = {
  title: 'Where the track lets go',
  text: 'The push is smallest at *θ = 180°*. Setting it to zero there gives the lowest height that works. For a lower release, solve *F = 0* for *θ* and you have the exact spot where the sled comes off.',
  math: ['F_N(180°) = mg({2h}/R - 5) = 0', 'h = 5/2 R'],
  view: 'sled',
  values: EXACT,
  at: 0.703,
};

const level: Level = {
  id: 'all-the-way-around',
  title: 'All the way around',
  brief: 'Drag the sled up the ramp and let go. There’s no friction, and nothing holds it to the track.',
  verb: 'Let go',
  overlayLabel: 'Normal force',
  controls: [height, mass],
  goals: [
    { id: 'around', text: 'Get the sled all the way around the loop' },
    { id: 'lowest', text: 'Do it from the lowest height that works' },
    { id: 'heavy', text: 'Do that again with a sled at least three times heavier' },
  ],
  steps: { default: [ON_RAMP, BOTTOM, AROUND, AT_TOP, HEIGHT], 'physics-c-mechanics': [ON_RAMP, BOTTOM, SMALLEST, LETS_GO] },
  build: (stage, done, hear) => new Scene(stage, done, hear),
};
export default level;

type Phase = 'ready' | 'sliding' | 'falling' | 'sliding-back' | 'braking' | 'still';

class Scene implements LevelScene {
  private readonly clock = new FixedClock();
  private readonly world = new THREE.Group();
  private readonly sled: THREE.Mesh;
  private readonly thread: THREE.Mesh;
  private readonly strobe: Strobe;
  private readonly pushes: Arrows;

  private values: Values = { height: height.start, mass: mass.start };
  private rider: Rider = { s: 0, v: 0 };
  private loose: Body & { angle: number; spin: number; z: number } = { x: 0, y: 0, vx: 0, vy: 0, angle: 0, spin: 0, z: 0 };
  private phase: Phase = 'ready';
  private offTrack = false;
  private time = 0;
  private shots = 0;
  private slowing = 0;
  private settling = 0;

  private readonly done: (result: Result) => void;
  private readonly hear: (cue: Cue) => void;

  constructor(stage: Stage, done: (result: Result) => void, hear: (cue: Cue) => void = () => {}) {
    this.done = done;
    this.hear = hear;
    this.world.position.y = FLOOR_GAP;
    stage.props.add(this.world);
    const ink = paint(INK);
    const brass = metal(BRASS);
    const timber = wood('#e7bf87', '#a06a35', 3);

    stage.floor = -BENCH_THICKNESS;
    const slab = prop(new RoundedBoxGeometry(10.9, BENCH_THICKNESS, 2.1, 5, 0.05), wood('#8a5a34', '#4d2d16'), -1.25, -BENCH_THICKNESS / 2, 0);
    const light = flash(3.6, -1.9, 3.2, -0.95);
    light.position.y = -BENCH_THICKNESS;
    stage.props.add(slab, light);

    // The track: a timber channel with painted sides. The sled's center rides 0.1 above its bed.
    const path: Frame[] = [];
    for (let s = 0; s <= track.length + 1e-6; s += track.length / 420) {
      const { x, y, heading } = track.at(s);
      path.push({ x, y, z: sideways(s), heading });
    }
    timber.side = THREE.DoubleSide;
    const enamel = paint('#ffffff', 0.3);
    enamel.side = THREE.DoubleSide;
    const lip = (z: number): [number, number][] => [[z - 0.022, -0.17], [z + 0.022, -0.17], [z + 0.022, -0.035], [z - 0.022, -0.035]];
    this.world.add(sweep(path, [[-0.185, -0.16], [0.185, -0.16], [0.185, -0.1], [-0.185, -0.1]], timber), sweep(path, lip(-0.2), enamel), sweep(path, lip(0.2), enamel));

    // Posts under the ramp and the flats.
    for (const s of [0.35, 1.9, 3.4, LOOP_START - 0.75, LOOP_END + 0.75, LOOP_END + 3.35]) {
      const { x, y, heading } = track.at(s);
      const under = y - 0.15 / Math.cos(heading);
      const z = sideways(s);
      this.world.add(
        post(x, z, -FLOOR_GAP, under, 0.045, ink),
        prop(new THREE.CylinderGeometry(0.15, 0.2, 0.07, 40), ink, x, -FLOOR_GAP + 0.035, z),
        prop(new THREE.CylinderGeometry(0.075, 0.075, 0.09, 32), brass, x, under - 0.05 - 0.1 * Math.abs(Math.sin(heading)), z),
      );
    }

    // Felt that stops the sled after the loop.
    const brake = track.at(BRAKE_START);
    this.world.add(prop(new THREE.BoxGeometry(BRAKE_LENGTH, 0.03, 0.34), paint('#f0654a', 0.95), brake.x + BRAKE_LENGTH / 2, -0.09, -SIDE_STEP));

    // Height ruler, and a thread that carries the release height across to the loop.
    // Both stand in line with the ramp, so the sled can be read straight off them.
    const scale = ruler(4);
    const rulerX = START_X - 0.75;
    scale.position.set(rulerX, 0, SIDE_STEP);
    this.world.add(scale, post(rulerX, SIDE_STEP - 0.09, -FLOOR_GAP, 4, 0.04, ink), prop(new THREE.CylinderGeometry(0.2, 0.26, 0.07, 40), ink, rulerX, -FLOOR_GAP + 0.035, SIDE_STEP - 0.05));
    const reach = 1.7 - rulerX;
    this.thread = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, reach, 8).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: INK }));
    this.thread.position.set(rulerX + reach / 2, 0, SIDE_STEP);
    this.world.add(this.thread);

    this.sled = sledWithRider();
    this.world.add(this.sled);
    this.strobe = new Strobe(this.world, this.sled, stage.paper, { keep: 1 });
    this.pushes = new Arrows(this.world, INK, 121, 0.03);
    this.overlay(false);
    this.rest();
  }

  set(values: Values) {
    this.values = values;
    this.rest();
  }

  run() {
    this.rest();
    this.pushes.clear();
    this.strobe.begin();
    this.strobe.expose(this.sled, 0);
    this.phase = 'sliding';
    this.hear({ at: 0, play: 'scrape', loud: 0.5, last: 2.4 });
    this.time = this.shots = this.settling = 0;
    this.clock.reset();
  }

  update(dt: number) {
    if (this.phase === 'ready' || this.phase === 'still') return false;
    this.clock.advance(dt, (step) => this.step(step));
    this.place();
    return true;
  }

  readouts() {
    const m = this.values.mass!;
    const free = this.offTrack;
    const y = free ? this.loose.y : track.at(this.rider.s).y;
    const v = free ? Math.hypot(this.loose.vx, this.loose.vy) : this.rider.v;
    const kinetic = 0.5 * m * v * v;
    const potential = m * G * Math.max(0, y);
    const full = mass.max * G * height.max;
    return [
      { label: 'Potential energy', value: `${potential.toFixed(0)} J`, amount: potential / full },
      { label: 'Kinetic energy', value: `${kinetic.toFixed(0)} J`, amount: kinetic / full },
    ];
  }

  bounds() {
    return { left: START_X - 1.1, right: 4.2, bottom: -0.72, top: TOP + FLOOR_GAP + 0.25 };
  }

  beat() {
    return `${EXPOSURE} s`;
  }

  overlay(on: boolean) {
    this.pushes.visible = on;
  }

  drag({ y }: { x: number; y: number }) {
    const wanted = clamp(y - FLOOR_GAP, height.min, height.max);
    return { ...this.values, height: Math.round(wanted / height.step) * height.step };
  }

  look(view: string, at: number): Look {
    const ride = record<Rider>({ s: releasePoint(this.values.height!), v: 0 }, (rider, dt) => {
      slide(track, rider, dt);
      return rider.s < BRAKE_START && rider.v >= 0;
    });
    this.rider = ride.at(at * ride.time);
    this.place();
    const point = track.at(this.rider.s);
    const [x, y] = [point.x, point.y + FLOOR_GAP];
    const size = push(point, this.rider.v) * 0.2;
    const forces = [arrow('gravity', x, y, 0, -0.2), arrow('normal', x, y, -Math.sin(point.heading) * size, Math.cos(point.heading) * size)];
    if (view === 'sled') return { focus: around(x, y + 0.2, 2.6, 1.2), forces };
    if (view === 'loop') return { focus: around(0, FLOOR_GAP + R, 3.4, 1.2), forces };
    return { focus: { ...this.bounds(), center: true }, forces: [] };
  }

  private rest() {
    this.phase = 'ready';
    this.offTrack = false;
    this.rider = { s: releasePoint(this.values.height!), v: 0 };
    this.sled.scale.setScalar(0.88 * Math.cbrt(this.values.mass!) ** 0.55);
    this.thread.position.y = this.values.height!;
    this.place();
  }

  private place() {
    if (this.offTrack) {
      this.sled.position.set(this.loose.x, this.loose.y, this.loose.z);
      this.sled.rotation.z = this.loose.angle;
      return;
    }
    const { x, y, heading } = track.at(this.rider.s);
    this.sled.position.set(x, y, sideways(this.rider.s));
    this.sled.rotation.z = heading;
  }

  private follow() {
    this.place();
    this.sled.updateMatrix();
    this.strobe.follow(this.time, poseOf(this.sled, this.sled.matrix).center);
  }

  private step(dt: number): boolean {
    this.time += dt;
    const { rider } = this;

    if (this.phase === 'falling') return this.tumble(dt);

    if (this.phase === 'braking') {
      rider.v = Math.max(0, rider.v - this.slowing * dt);
      rider.s += rider.v * dt;
      if (rider.v > 0) return true;
      this.phase = 'still';
      return false;
    }

    slide(track, rider, dt);
    if (this.phase === 'sliding-back') {
      // The run is over. Bleed off speed so the sled comes to rest on the flat.
      this.settling += dt;
      rider.v *= Math.exp(-0.9 * dt);
      const flat = track.at(rider.s).heading === 0;
      if (this.settling < 12 && !(flat && Math.abs(rider.v) < 0.05)) return true;
      this.phase = 'still';
      return false;
    }

    const point = track.at(rider.s);
    const force = push(point, rider.v);
    this.follow();
    if (this.time >= (this.shots + 1) * EXPOSURE - 1e-9) {
      this.shots++;
      this.place();
      this.strobe.expose(this.sled, this.time);
      const length = force * PUSH_SCALE;
      this.pushes.add(point.x, point.y, sideways(rider.s) + 0.26, -Math.sin(point.heading) * length, Math.cos(point.heading) * length);
    }

    const inLoop = rider.s > LOOP_START && rider.s < LOOP_END;
    if (inLoop && force < -0.02) {
      // The track can't pull, so from here the sled is a projectile.
      this.loose = {
        x: point.x,
        y: point.y,
        vx: rider.v * Math.cos(point.heading),
        vy: rider.v * Math.sin(point.heading),
        angle: point.heading,
        spin: rider.v / R,
        z: sideways(rider.s),
      };
      this.phase = 'falling';
      this.offTrack = true;
      this.finish(`Came off ${point.y.toFixed(2)} m up`, false);
    } else if (inLoop && rider.v < 0) {
      this.phase = 'sliding-back';
      this.finish(`Ran out of speed ${point.y.toFixed(2)} m up`, false);
    } else if (rider.s >= BRAKE_START) {
      this.phase = 'braking';
      this.slowing = rider.v ** 2 / (2 * (BRAKE_LENGTH - 0.3));
      this.finish('Made it around', true);
    }
    return true;
  }

  /** Falls inside the loop and rattles to a stop at the bottom. */
  private tumble(dt: number): boolean {
    const body = this.loose;
    fall(body, dt);
    body.angle += body.spin * dt;
    const [dx, dy] = [body.x, body.y - R];
    const out = Math.hypot(dx, dy);
    if (out > R) {
      const [nx, ny] = [dx / out, dy / out];
      const into = body.vx * nx + body.vy * ny;
      const along = (-body.vx * ny + body.vy * nx) * 0.985;
      body.x = nx * R;
      body.y = R + ny * R;
      const back = into > 0.3 ? -0.25 * into : 0;
      if (into > 0.5) this.hear({ at: this.time, play: 'clack', loud: Math.min(1, into / 4) });
      body.vx = back * nx - along * ny;
      body.vy = back * ny + along * nx;
      // Lie flat against the track, whichever way up is nearer.
      const flat = Math.atan2(ny, nx) + Math.PI / 2;
      const turns = Math.round((body.angle - flat) / Math.PI);
      body.spin = (flat + turns * Math.PI - body.angle) * 14;
      this.settling += dt;
    }
    // `settling` only counts time spent touching the track.
    if (!this.settling) this.follow();
    if (this.settling < 1.5 || (this.settling < 4 && Math.hypot(body.vx, body.vy) > 0.05)) return true;
    body.vx = body.vy = 0;
    this.phase = 'still';
    return false;
  }

  private finish(headline: string, madeIt: boolean) {
    this.done({ headline, met: judge(this.values, madeIt) });
  }
}

function sideways(s: number) {
  return SIDE_STEP * (1 - 2 * THREE.MathUtils.smoothstep(s, LOOP_START, LOOP_END));
}
