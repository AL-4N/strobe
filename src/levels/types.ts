import type { CourseId } from '../courses/types.ts';
import type { Stage } from '../stage/stage.ts';
import type { Force } from './forces.ts';
import type { SheetId } from './sheet.ts';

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
  /** For picking between things instead of sliding: one name per whole number from `min`. */
  names?: string[];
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

export type Sound = 'pop' | 'clack' | 'thud' | 'crack' | 'tick' | 'click' | 'splash' | 'pour' | 'scrape' | 'twang' | 'hum' | 'tone' | 'ping' | 'whoosh';

/** A sound at a moment in the run. */
export interface Cue {
  /** Seconds into the run. */
  at: number;
  play: Sound;
  /** 0 to 1. Left out, it's 1. */
  loud?: number;
  /** For `tone`, `hum` and `ping`, in hertz. */
  pitch?: number;
  /** For sounds that carry on, how many seconds of the run they last. */
  last?: number;
}

export interface Bounds {
  left: number;
  right: number;
  bottom: number;
  top: number;
  /** Keep this in the middle of the free space instead of standing it on the bottom. */
  center?: boolean;
}

/** A question asked before the answer is shown. It never blocks the way forward. */
export interface Ask {
  question: string;
  choices: string[];
  /** Index of the right choice. */
  right: number;
  /** Shown after any choice. */
  because: string;
}

/**
 * One step of "Why it works". The camera moves in on something and shows the
 * forces on it. In `text`, wrap symbols in asterisks. `math` and the sheet are read by `toMathML`.
 */
export interface Step {
  title: string;
  text: string;
  /** Formulas this step starts from, by their names in `sheet.ts`. They show as the course's own AP equation sheet prints them. */
  sheet?: SheetId[];
  /** What those formulas turn into here. Several lines read as one worked line after another. */
  math?: string | string[];
  /** Which close-up to use. The level's scene knows it by name. */
  view: string;
  /** Controls to show this step with. Left out, the player's own settings are used. */
  values?: Values;
  /** How far through the run to stop, from 0 to 1, or the name of a moment the level marks. */
  at?: number | string;
  /** Adds a slider with this label, so the player can move through the run by hand. */
  scrub?: string;
  ask?: Ask;
}

/** What a step puts on screen: where the camera looks, and which arrows to draw. */
export interface Look {
  focus: Bounds;
  forces: Force[];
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
  /** Poses the scene part of the way through a run, for one step of the explanation. */
  look(view: string, at: number): Look;
  /** Where a named moment comes in the run, from 0 to 1. */
  moment?(name: string): number;
  /** The time between marks on the trail the last run left, such as "0.2 s". */
  beat?(): string | undefined;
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
  /** "Why it works", one close-up at a time. */
  steps: { default: Step[] } & Partial<Record<CourseId, Step[]>>;
  /** `hear` is called as each sound in the run comes up. */
  build(stage: Stage, done: (result: Result) => void, hear?: (cue: Cue) => void): LevelScene;
}
