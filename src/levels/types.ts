import type { CourseId } from '../courses/types.ts';
import type { Stage } from '../stage/stage.ts';

export interface Control {
  id: string;
  label: string;
  /** The symbol used in the note's equations, for example "v". */
  symbol: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  start: number;
}

export type Values = Record<string, number>;

export interface Goal {
  id: string;
  text: string;
}

/** A live number shown beside the controls. */
export interface Readout {
  label: string;
  value: string;
  /** Bar length, 0 to 1. With `signed`, -1 to 1 drawn from the middle. */
  amount: number;
  signed?: boolean;
}

export interface Result {
  /** What happened, said plainly: "0.42 m short". */
  headline: string;
  /** Ids of the goals this run met. */
  met: string[];
}

export interface Bounds {
  left: number;
  right: number;
  bottom: number;
  top: number;
}

/** Shown when the player asks why. In `text`, wrap symbols in asterisks. `math` is MathML. */
export interface Note {
  title: string;
  body: ({ text: string } | { math: string })[];
}

/** The running 3D part of a level. */
export interface LevelScene {
  /** Controls changed. Only called while nothing is running. */
  set(values: Values): void;
  run(): void;
  /** Advances by `dt` seconds. Return true while anything is still moving. */
  update(dt: number): boolean;
  readouts(): Readout[];
  /** The part of the world, in metres, that must stay in view. */
  bounds(): Bounds;
  /** Turns the extra layer (velocity arrows, force arrows) on or off. */
  overlay(on: boolean): void;
  /** The player is dragging at a point in the world. Returns new control values. */
  drag(point: { x: number; y: number }): Values;
}

export interface Level {
  id: string;
  title: string;
  /** One or two sentences: the setup and what to try. */
  brief: string;
  /** The word on the main button. */
  verb: string;
  overlayLabel: string;
  controls: Control[];
  /** In order: make it work, make it work well, use what you noticed. */
  goals: Goal[];
  notes: { default: Note } & Partial<Record<CourseId, Note>>;
  build(stage: Stage, done: (result: Result) => void): LevelScene;
}
