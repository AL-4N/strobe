import type * as THREE from 'three';
import { ForceLayer } from '../stage/arrows.ts';
import type { Stage } from '../stage/stage.ts';
import { pickFlashes, poseOf, type Flash } from '../stage/copies.ts';
import { DOT, Strobe } from '../stage/strobe.ts';
import type { Force } from './forces.ts';
import type { Bounds, Control, Cue, Level, LevelScene, Look, Readout, Result, Step, Values } from './types.ts';

/** How finely the path of a run is drawn. */
const FINE = 240;

/** A whole run worked out in advance, so it can be played, paused, scrubbed and tested. */
export interface Plan<S> {
  /** How long the run lasts, in seconds of real physics. */
  time: number;
  at(t: number): S;
  result: Result;
  /** Moments worth naming, in seconds, such as when two things collide. */
  marks?: Record<string, number>;
  /** What the run sounds like, in any order. */
  sounds?: Cue[];
}

type Knobs = Record<string, Omit<Control, 'id'>>;
type Of<K extends Knobs> = { [Id in keyof K]: number };

/** The 3D side of a level. */
export interface Rig<S, V> {
  /** Puts everything where it belongs at this moment. */
  draw(state: S, values: V, t: number): void;
  readouts(state: S, values: V): Readout[];
  bounds: Bounds;
  /** Arrows for the extra layer. */
  forces?(state: S, values: V): Force[];
  /** Objects that leave a strobe trail behind. */
  trail?: THREE.Mesh[];
  /** Say false while something else still has to sweep through the spot, such as a spring opening. Then there's no copy to run into. */
  clear?(state: S): boolean;
  /** Set to false where the level draws the path itself. */
  line?: false;
  /** How many runs stay on screen. Leave it at 1 unless different settings take clearly different paths. */
  runs?: number;
  drag?(point: { x: number; y: number }, values: V): Partial<V>;
  /** Close-ups for "Why it works", by name. */
  views: Record<string, (state: S, values: V, t: number) => Look>;
}

interface Spec<S, K extends Knobs> extends Omit<Level, 'controls' | 'steps' | 'build'> {
  controls: K;
  /** Shortest time between strobe copies, in seconds of physics. Slow or large objects get a multiple of it. */
  every?: number;
  /** Says how long the time between marks is, for levels that don't run in seconds. */
  span?(time: number): string;
  /** Seconds of physics shown per second of watching. Above 1 is sped up. */
  pace?: number;
  plan(values: Of<K>): Plan<S>;
  steps: { default: Step[] } & Partial<Level['steps']>;
  rig(stage: Stage): Rig<S, Of<K>>;
}

export interface PlannedLevel extends Level {
  plan(values: Values): Plan<unknown>;
}

/** Builds a level from a plan of its run and a set of props that can show any moment of it. */
export function defineLevel<S, K extends Knobs>(spec: Spec<S, K>): PlannedLevel {
  const { controls, rig: _rig, every: _every, pace: _pace, span: _span, plan, ...level } = spec;
  return {
    ...level,
    controls: Object.entries(controls).map(([id, control]) => ({ id, ...control })),
    plan: (values) => plan(values as Of<K>),
    build: (stage, done, hear) => new Show(stage, done, spec, hear),
  };
}

class Show<S, K extends Knobs> implements LevelScene {
  private readonly rig: Rig<S, Of<K>>;
  private readonly strobes: Strobe[];
  private readonly layer: ForceLayer;
  private readonly spec: Spec<S, K>;
  private readonly done: (result: Result) => void;
  private readonly hear: ((cue: Cue) => void) | undefined;
  private values!: Of<K>;
  private plan!: Plan<S>;
  private t = 0;
  private flashes: Flash[] = [];
  private shots = 0;
  /** How many of the `FINE` parts of the path have been drawn. */
  private drawn = 0;
  /** How far into the run the sounds have been played. */
  private heard = -1;
  private playing = false;

  constructor(stage: Stage, done: (result: Result) => void, spec: Spec<S, K>, hear?: (cue: Cue) => void) {
    this.hear = hear;
    this.spec = spec;
    this.done = done;
    this.rig = spec.rig(stage);
    this.strobes = (this.rig.trail ?? []).map((mesh) => new Strobe(stage.props, mesh, stage.paper, { keep: this.rig.runs ?? 1, line: this.rig.line ?? true }));
    this.layer = new ForceLayer(stage.props);
    this.layer.visible = false;
    this.set(Object.fromEntries(Object.entries(spec.controls).map(([id, { start }]) => [id, start])));
  }

  set(values: Values) {
    this.values = values as Of<K>;
    this.plan = this.spec.plan(this.values);
    this.playing = false;
    this.t = 0;
    for (const strobe of this.strobes) strobe.visible = true;
    this.draw(0);
  }

  run() {
    this.t = this.shots = this.drawn = 0;
    this.heard = -1;
    this.playing = true;
    if (!this.strobes.length) return;
    const { time } = this.plan;
    // An egg that cracks is hidden by the end, but its shell still needs the space.
    const end = this.poses(time).map(({ pose }) => pose);
    this.flashes = pickFlashes((t) => this.poses(t).map(({ pose, shown }) => (shown ? pose : undefined)), end, time, this.spec.every ?? 0.1, DOT, (t) => this.rig.clear?.(this.plan.at(t)) ?? true);
    for (const strobe of this.strobes) strobe.begin();
  }

  update(dt: number) {
    if (!this.playing) return false;
    const end = this.plan.time;
    // A tab that was in the background can report a huge dt. Don't skip the run.
    const pace = this.spec.pace ?? 1;
    this.t = Math.min(end, this.t + Math.min(dt, 0.1) * pace);
    for (const cue of this.plan.sounds ?? []) {
      // A run can be shown slower or faster than life. Sounds that carry on have to keep up with it.
      if (cue.at > this.heard && cue.at <= this.t) this.hear?.(cue.last ? { ...cue, last: cue.last / pace } : cue);
    }
    this.heard = this.t;
    if (this.strobes.length) this.expose();
    this.draw(this.t);
    if (this.t >= end) {
      this.playing = false;
      this.done(this.plan.result);
    }
    return true;
  }

  /** Brings the trail up to now. The path is drawn in even steps of time, so a slow computer gets the same one. */
  private expose() {
    const step = this.plan.time / FINE;
    for (; this.drawn <= FINE && this.drawn * step <= this.t + 1e-9; this.drawn++) {
      const t = this.drawn * step;
      this.poses(t).forEach(({ pose, shown }, i) => this.strobes[i]!.follow(t, shown ? pose.center : undefined));
    }
    for (; this.shots < this.flashes.length && this.flashes[this.shots]!.t <= this.t + 1e-9; this.shots++) {
      const { t, object, pose, copy } = this.flashes[this.shots]!;
      this.strobes[object]![copy ? 'add' : 'dot'](pose, t);
    }
  }

  readouts() {
    return this.rig.readouts(this.plan.at(this.t), this.values);
  }

  bounds() {
    return this.rig.bounds;
  }

  overlay(on: boolean) {
    this.layer.visible = on;
  }

  drag(point: { x: number; y: number }): Values {
    const wanted: Partial<Of<K>> = this.rig.drag?.(point, this.values) ?? {};
    return Object.fromEntries(
      Object.entries(wanted).map(([id, value]) => {
        const { min, max, step } = this.spec.controls[id]!;
        return [id, Math.min(max, Math.max(min, Math.round((value as number) / step) * step))];
      }),
    );
  }

  look(view: string, at: number): Look {
    for (const strobe of this.strobes) strobe.visible = false;
    this.t = at * this.plan.time;
    this.draw(this.t);
    this.layer.draw([]);
    return this.rig.views[view]!(this.plan.at(this.t), this.values, this.t);
  }

  moment(name: string) {
    const mark = this.plan.marks?.[name];
    if (mark === undefined) throw new Error(`No moment called ${name}`);
    return Math.min(1, mark / this.plan.time);
  }

  beat() {
    const [first] = this.flashes;
    // Something that never moved left no marks to read.
    if (!first || !this.flashes.some(({ object, pose }) => object === first.object && pose.center.distanceTo(first.pose.center) > DOT)) return undefined;
    const time = this.flashes.find(({ t }) => t > first.t)!.t - first.t;
    return this.spec.span?.(time) ?? `${Number(time.toFixed(3))} s`;
  }

  /** Where each trailing object is at a moment, and whether it can be seen. */
  private poses(t: number) {
    this.draw(t);
    return this.rig.trail!.map((mesh) => {
      mesh.updateWorldMatrix(true, false);
      return { pose: poseOf(mesh, mesh.matrixWorld), shown: mesh.visible };
    });
  }

  private draw(t: number) {
    const state = this.plan.at(t);
    this.rig.draw(state, this.values, t);
    this.layer.draw(this.rig.forces?.(state, this.values) ?? []);
  }
}

/**
 * Steps an equation of motion forward and keeps the whole run. `advance` changes
 * the state in place and returns false to end the run.
 */
export function record<S extends object>(start: S, advance: (state: S, dt: number, t: number) => boolean | void, limit = 20, dt = 1 / 960) {
  const every = 4;
  const frames: S[] = [{ ...start }];
  const state = { ...start };
  let steps = 0;
  while (steps * dt < limit) {
    const more = advance(state, dt, ++steps * dt);
    if (steps % every === 0 || more === false) frames.push({ ...state });
    if (more === false) break;
  }
  const time = steps * dt;
  const at = (t: number): S => {
    const i = Math.min(frames.length - 1, Math.max(0, t / (dt * every)));
    const [a, b] = [frames[Math.floor(i)]!, frames[Math.min(frames.length - 1, Math.floor(i) + 1)]!];
    const part = i % 1;
    const mixed = { ...b };
    for (const key in a) {
      const [from, to] = [a[key], b[key]];
      if (typeof from === 'number' && typeof to === 'number') (mixed[key] as number) = from + (to - from) * part;
    }
    return mixed;
  };
  return { time, at, end: { ...state } };
}

/** Square-ish framing around a point, for close-ups. `size` is its height in metres. */
export const around = (x: number, y: number, size: number, wide = 1.5): Bounds => ({
  left: x - (size * wide) / 2,
  right: x + (size * wide) / 2,
  bottom: y - size / 2,
  top: y + size / 2,
  center: true,
});

/** Within `slack` of a target. The hair on the end forgives rounding in the sliders. */
export const near = (value: number, target: number, slack: number) => Math.abs(value - target) <= slack + 1e-9;

/** Keeps the ids whose test passed. */
export const met = (tests: Record<string, boolean>) => Object.keys(tests).filter((id) => tests[id]);
