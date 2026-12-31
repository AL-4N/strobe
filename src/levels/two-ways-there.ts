import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { FixedClock } from '../physics/clock.ts';
import { clamp, deg, G, rad } from '../physics/constants.ts';
import { fall, launch, range, type Body } from '../physics/projectile.ts';
import { Arrows } from '../stage/arrows.ts';
import { bench, BRASS, CHALK, flash, INK, metal, paint, post, prop, turned, wood } from '../stage/props.ts';
import type { Stage } from '../stage/stage.ts';
import { Strobe } from '../stage/strobe.ts';
import { arrow } from './forces.ts';
import { around } from './kit.ts';
import type { Level, LevelScene, Look, Result, Step, Values, Cue } from './types.ts';

/** The launcher's pivot and the cup's rim are at the same height, so the range equation applies. */
const HEIGHT = 1;
const CUP_X = 8;
const BALL = 0.13;
const CUP = { inner: 0.31, outer: 0.37, floor: 0.52 };
/** How far off-center the ball can cross the rim and still drop in. */
const FORGIVENESS = 0.25;
const EXPOSURE = 0.1;
const BARREL = 0.95;
/** The bench ends here. Long shots carry on over the edge and land on the paper. */
const BENCH_END = 10.7;
const BENCH_THICKNESS = 0.34;
/** Metres of arrow per m/s: for the aim arrow, and for the small arrows on each exposure. */
const AIM_SCALE = 0.3;
const VELOCITY_SCALE = 0.075;

const speed = { id: 'speed', label: 'Launch speed', symbol: 'v', unit: 'm/s', min: 4, max: 11.5, step: 0.1, start: 7.5 };
const angle = { id: 'angle', label: 'Angle', symbol: 'θ', unit: '°', min: 5, max: 85, step: 1, start: 35 };

export interface Shot {
  speed: number;
  angle: number;
  /** Where the ball came back to rim height, relative to the middle of the cup. */
  miss: number;
}

/** Which goals a shot meets, given the shots that landed before it. */
export function judge(shot: Shot, landed: Shot[]) {
  if (Math.abs(shot.miss) > FORGIVENESS) return [];
  const met = ['land'];
  const partner = landed.some(
    (past) => Math.abs(past.speed - shot.speed) < 0.05 && Math.abs(past.angle - shot.angle) > 8,
  );
  if (partner) met.push('other-angle');
  if (shot.speed <= 8.8 + 1e-6) met.push('slowest');
  return met;
}

const FORCES: Step = {
  title: 'One force in the air',
  text: 'Here is the ball just after launch. The only arrow on it is its weight. The launcher stopped pushing the moment the ball left it.',
  sheet: ['newton'],
  math: 'a_x = 0,  a_y = -g',
  view: 'ball',
  values: { angle: 60, speed: 9.5 },
  at: 0.22,
  ask: {
    question: 'Which forces act on the ball while it flies?',
    choices: ['Only gravity', 'Gravity and a forward push', 'None'],
    right: 0,
    because: 'A push needs something touching the ball. It keeps moving forward because nothing slows it down.',
  },
};
const SPLIT: Step = {
  title: 'Two motions at once',
  text: 'Slide the ball along its path. The sideways arrow never changes, because nothing pushes sideways. The upward one loses 9.8 m/s every second, flips over at the top, and grows downward.',
  sheet: ['velocity'],
  math: ['v_x = v cos θ', 'v_y = v sin θ - gt'],
  view: 'velocity',
  values: { angle: 60, speed: 9.5 },
  at: 0.12,
  scrub: 'Move the ball',
};
const TRADE: Step = {
  title: 'Time against speed',
  text: 'A steep shot buys time in the air. A flat shot buys speed across. Distance needs both, so two different trades can come out equal.',
  sheet: ['position'],
  math: ['t = {2v sin θ}/g', 'R = (v cos θ) t'],
  view: 'path',
  values: { angle: 60, speed: 9.5 },
  at: 0.5,
  scrub: 'Move the ball',
};
const PAIRS: Step = {
  title: 'The partner angle',
  text: 'This is the same speed at 30° instead of 60°. The sine of *2θ* is the same for *θ* and *90° − θ*, so both land in the same place.',
  math: ['R = {v^2 sin 2θ}/g', 'sin 60° = sin 120°'],
  view: 'path',
  values: { angle: 30, speed: 9.5 },
  at: 1,
};
const SLOPE: Step = {
  title: 'Where the slope is zero',
  text: 'Range is a function of angle, so look for the flat top of its curve. The slope is zero when *2θ = 90°*. On either side the curve falls away evenly, which is why angles pair up.',
  math: '{dR}/{dθ} = {2v^2 cos 2θ}/g = 0',
  view: 'path',
  values: { angle: 30, speed: 9.5 },
  at: 1,
};
const SLOWEST: Step = {
  title: 'Where the slowest launch lives',
  text: 'At 45° the two angles merge and *sin 2θ* is as big as it gets, 1. No other angle reaches the cup with less speed.',
  math: ['sin 2θ = 1  "so"  θ = 45°', 'v_"min" = sqrt{gR}'],
  view: 'path',
  values: { angle: 45, speed: 8.9 },
  at: 1,
  scrub: 'Move the ball',
};

const level: Level = {
  id: 'two-ways-there',
  title: 'Two ways there',
  brief: 'Drag to aim, then launch. The ball leaves a copy of itself every 0.1 seconds.',
  verb: 'Launch',
  overlayLabel: 'Velocity arrows',
  controls: [angle, speed],
  goals: [
    { id: 'land', text: 'Land the ball in the cup' },
    { id: 'other-angle', text: 'Land it at the same speed from a different angle' },
    { id: 'slowest', text: 'Land it with the slowest launch that can reach' },
  ],
  steps: { default: [FORCES, SPLIT, TRADE, PAIRS, SLOWEST], 'physics-c-mechanics': [FORCES, SPLIT, SLOPE, SLOWEST] },
  build: (stage, done, hear) => new Scene(stage, done, hear),
};
export default level;

type Phase = 'ready' | 'flying' | 'in-cup' | 'loose' | 'still';

class Scene implements LevelScene {
  private readonly clock = new FixedClock();
  private readonly barrel: THREE.Group;
  /** Slides back inside the barrel's mount when it fires. */
  private readonly tube: THREE.Group;
  private readonly cup: THREE.Group;
  private readonly ball: THREE.Mesh;
  private readonly strobe: Strobe;
  private readonly aim: Arrows;
  private readonly across: Arrows;
  private readonly up: Arrows;

  private values: Values = { angle: angle.start, speed: speed.start };
  private body: Body = launch(0, 0);
  private phase: Phase = 'ready';
  private time = 0;
  private shots = 0;
  private sinceCup = 0;
  private bounces = 0;
  /** The trail runs from the muzzle to the first thing the ball touches. */
  private tracing = false;
  private highest = 0;
  private landed: Shot[] = [];

  private readonly done: (result: Result) => void;
  private readonly hear: (cue: Cue) => void;

  constructor(stage: Stage, done: (result: Result) => void, hear: (cue: Cue) => void = () => {}) {
    this.done = done;
    this.hear = hear;
    const { props, paper } = stage;
    const ink = paint(INK);
    const brass = metal(BRASS);
    stage.floor = -BENCH_THICKNESS;
    props.add(bench(10, -1.15, BENCH_END, BENCH_THICKNESS));
    const light = flash(10.5, -1.9, 2.9, -0.95);
    light.position.y = -BENCH_THICKNESS;
    props.add(light);

    // Launcher: a barrel swung between two timber cheeks on a turned plate.
    const cheek = new THREE.Shape();
    cheek.moveTo(-0.44, 0).lineTo(0.44, 0).lineTo(0.29, HEIGHT);
    cheek.absarc(0, HEIGHT, 0.29, 0, Math.PI, false);
    cheek.lineTo(-0.44, 0);
    const slab = new THREE.ExtrudeGeometry(cheek, { depth: 0.12, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 5, curveSegments: 40 });
    const green = paint('#17594f', 0.3);
    props.add(prop(slab, green, 0, 0.07, 0.25), prop(slab.clone(), green, 0, 0.07, -0.37));
    props.add(prop(new RoundedBoxGeometry(1.25, 0.09, 1.1, 4, 0.03), wood('#8a5a34', '#4d2d16'), 0, 0.045, 0));
    for (const z of [0.45, -0.45]) {
      const knob = prop(new THREE.SphereGeometry(0.13, 32, 24), brass, 0, HEIGHT, z);
      knob.scale.z = 0.5;
      props.add(knob);
    }

    this.barrel = new THREE.Group();
    this.barrel.position.set(0, HEIGHT, 0);
    this.tube = new THREE.Group();
    this.tube.add(
      turned(
        [[0, -0.27], [0.12, -0.25], [0.2, -0.17], [0.21, 0], [0.18, 0.72], [0.18, 0.78], [0.225, 0.8], [0.225, 0.93], [0.2, BARREL], [0.15, BARREL], [0.14, 0.5], [0, 0.5]],
        ink,
      ),
      turned([[0.2, 0.2], [0.222, 0.205], [0.222, 0.29], [0.198, 0.3]], brass),
      turned([[0.184, 0.6], [0.206, 0.605], [0.206, 0.66], [0.182, 0.67]], brass),
      prop(new THREE.SphereGeometry(0.075, 24, 18), brass, 0, -0.32),
    );
    this.barrel.add(this.tube);
    props.add(this.barrel);

    // Cup on a stand.
    this.cup = new THREE.Group();
    this.cup.position.set(CUP_X, 0, 0);
    const bowl = turned(
      [[0, CUP.floor - 0.06], [0.25, CUP.floor - 0.06], [0.29, CUP.floor - 0.03], [CUP.outer, HEIGHT - 0.02], [CUP.outer - 0.015, HEIGHT], [CUP.inner + 0.01, HEIGHT], [CUP.inner, HEIGHT - 0.02], [0.25, CUP.floor], [0, CUP.floor]],
      paint('#3c5fd8'),
    );
    (bowl.material as THREE.Material).side = THREE.DoubleSide;
    const rim = prop(new THREE.TorusGeometry((CUP.inner + CUP.outer) / 2, 0.034, 16, 72).rotateX(Math.PI / 2), brass, 0, HEIGHT - 0.012);
    this.cup.add(
      bowl,
      rim,
      post(0, 0, 0.05, CUP.floor - 0.05, 0.045, brass),
      turned([[0, 0.09], [0.06, 0.09], [0.1, 0.06], [0.24, 0.05], [0.28, 0.02], [0.28, 0], [0, 0]], ink),
    );
    props.add(this.cup);

    this.ball = prop(new THREE.SphereGeometry(BALL, 48, 32), paint(CHALK, 0.22));
    props.add(this.ball);
    this.strobe = new Strobe(props, this.ball, paper);
    this.aim = new Arrows(props, INK, 1, 0.034);
    this.across = new Arrows(props, INK, 60);
    this.up = new Arrows(props, '#2442bd', 60);
    this.overlay(false);
    this.rest();
  }

  set(values: Values) {
    this.values = values;
    this.rest();
  }

  run() {
    this.rest();
    this.aim.clear();
    this.across.clear();
    this.up.clear();
    this.strobe.begin();
    this.body = launch(this.values.speed!, rad(this.values.angle!), 0, HEIGHT);
    this.phase = 'flying';
    this.hear({ at: 0, play: 'pop' });
    this.time = this.shots = this.sinceCup = this.bounces = 0;
    this.tracing = true;
    this.clock.reset();
  }

  update(dt: number) {
    if (this.phase === 'ready' || this.phase === 'still') return false;
    this.clock.advance(dt, (step) => this.step(step));
    this.ball.position.set(this.body.x, this.body.y, 0);
    this.highest = Math.max(this.highest, this.body.y);
    this.tube.position.y = -0.17 * Math.exp(-9 * this.time) * Math.cos(14 * this.time);
    // A light knock when the ball drops in.
    this.cup.rotation.z = this.phase === 'in-cup' ? -0.09 * Math.exp(-6 * this.sinceCup) * Math.sin(24 * this.sinceCup) : 0;
    return true;
  }

  readouts() {
    const v = this.phase === 'ready' ? launch(this.values.speed!, rad(this.values.angle!)) : this.body;
    const still = this.phase === 'still' || this.phase === 'in-cup';
    const [vx, vy] = still ? [0, 0] : [v.vx, v.vy];
    return [
      { label: 'Across', value: `${vx.toFixed(1).replace('-', '−')} m/s`, amount: vx / speed.max, signed: true },
      { label: 'Up', value: `${vy.toFixed(1).replace('-', '−')} m/s`, amount: vy / speed.max, signed: true },
    ];
  }

  bounds() {
    return { left: -1.2, right: 10.8, bottom: -0.75, top: Math.max(4, this.highest + 0.4) };
  }

  beat() {
    return `${EXPOSURE} s`;
  }

  overlay(on: boolean) {
    this.across.visible = this.up.visible = on;
  }

  drag({ x, y }: { x: number; y: number }) {
    const pull = (Math.hypot(x, y - HEIGHT) - BARREL) / AIM_SCALE;
    return {
      angle: Math.round(clamp(deg(Math.atan2(y - HEIGHT, Math.max(x, 0.001))), angle.min, angle.max)),
      speed: Math.round(clamp(pull, speed.min, speed.max) * 10) / 10,
    };
  }

  look(view: string, at: number): Look {
    const start = launch(this.values.speed!, rad(this.values.angle!), 0, HEIGHT);
    const body = { ...start };
    fall(body, (at * 2 * start.vy) / G);
    this.aim.clear();
    // Runs from the muzzle, not from inside the barrel.
    const { x, y, vx, vy } = body;
    this.ball.position.set(x, y, 0);
    if (view === 'ball') return { focus: around(x, y - 0.12, 1.5), forces: [arrow('gravity', x, y, 0, -0.5)] };
    const parts = [arrow('velocity', x, y, vx * 0.09, 0, 'v_x'), arrow('velocity', x, y, 0, vy * 0.09, 'v_y')];
    if (view === 'velocity') return { focus: around(x, y, 2.6), forces: parts };
    return { focus: { left: -0.6, right: 9, bottom: -0.4, top: 4.4, center: true }, forces: [arrow('velocity', x, y, vx * 0.12, vy * 0.12)] };
  }

  /** Ball loaded at the muzzle, arrow showing the launch velocity. */
  private rest() {
    const a = rad(this.values.angle!);
    const [cos, sin] = [Math.cos(a), Math.sin(a)];
    this.phase = 'ready';
    this.barrel.rotation.z = a - Math.PI / 2;
    this.ball.position.set(cos * (BARREL - 0.04), HEIGHT + sin * (BARREL - 0.04), 0);
    this.cup.rotation.z = 0;
    this.tube.position.y = 0;
    this.aim.clear();
    const reach = this.values.speed! * AIM_SCALE;
    this.aim.add(cos * (BARREL + 0.14), HEIGHT + sin * (BARREL + 0.14), 0, cos * reach, sin * reach);
  }

  private step(dt: number): boolean {
    const { body } = this;
    const before = body.y;
    fall(body, dt);
    this.time += dt;
    const ground = body.x > BENCH_END ? BALL - BENCH_THICKNESS : BALL;
    if (this.tracing) this.trace(ground);

    if (this.phase === 'flying') {
      if (before > HEIGHT && body.y <= HEIGHT && body.vy < 0) this.reachRim();
      return true;
    }

    if (this.phase === 'in-cup') {
      this.sinceCup += dt;
      const side = CUP.inner - BALL - 0.04;
      const off = body.x - CUP_X;
      if (Math.abs(off) > side) {
        body.x = CUP_X + Math.sign(off) * side;
        body.vx *= -0.35;
      }
      if (body.y < CUP.floor + BALL) {
        body.y = CUP.floor + BALL;
        body.vy = Math.abs(body.vy) * 0.25;
        body.vx *= 0.6;
      }
      if (this.sinceCup < 1.4) return true;
      body.vx = body.vy = 0;
      this.phase = 'still';
      return false;
    }

    // Loose: bounce on the floor, and off the outside of the cup.
    if (body.y < ground) {
      this.tracing = false;
      body.y = ground;
      body.vy = Math.abs(body.vy) * 0.55;
      body.vx *= 0.8;
      this.hear({ at: this.time, play: 'thud', loud: 0.5 / (this.bounces + 1) });
      if (++this.bounces > 7) {
        this.phase = 'still';
        return false;
      }
    }
    const off = body.x - CUP_X;
    if (body.y < HEIGHT && body.y > CUP.floor - 0.1 && Math.abs(off) < CUP.outer + BALL) {
      this.tracing = false;
      body.x = CUP_X + Math.sign(off) * (CUP.outer + BALL);
      body.vx *= -0.4;
    }
    return true;
  }

  private trace(ground: number) {
    const { x, y } = this.body;
    if (Math.hypot(x, y - HEIGHT) > BARREL) this.strobe.follow(this.time, new THREE.Vector3(x, Math.max(y, ground)));
    if (this.time < (this.shots + 1) * EXPOSURE - 1e-9) return;
    this.shots++;
    if (Math.hypot(x, y - HEIGHT) > BARREL && y > ground) this.expose();
  }

  private expose() {
    const { x, y, vx, vy } = this.body;
    this.ball.position.set(x, y, 0);
    this.strobe.expose(this.ball, this.time);
    this.across.add(x, y, BALL + 0.05, vx * VELOCITY_SCALE, 0);
    this.up.add(x, y, BALL + 0.05, 0, vy * VELOCITY_SCALE);
  }

  private reachRim() {
    const shot: Shot = {
      speed: this.values.speed!,
      angle: this.values.angle!,
      miss: range(this.values.speed!, rad(this.values.angle!)) - CUP_X,
    };
    const met = judge(shot, this.landed);
    const off = Math.abs(shot.miss);
    let headline = `${off.toFixed(2)} m ${shot.miss < 0 ? 'short' : 'too far'}`;

    if (met.length) {
      this.landed.push(shot);
      this.phase = 'in-cup';
      this.tracing = false;
      headline = 'In the cup';
      this.hear({ at: this.time, play: 'clack', loud: 0.7 });
    } else {
      this.phase = 'loose';
      if (off < CUP.outer + BALL * 0.7) {
        this.tracing = false;
        headline = 'Off the rim';
        this.hear({ at: this.time, play: 'clack' });
        this.body.vy *= -0.45;
        this.body.vx = Math.sign(shot.miss) * Math.max(0.8, Math.abs(this.body.vx) * 0.4);
      }
    }
    this.done({ headline, met });
  }
}
