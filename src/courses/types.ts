import type { LevelEntry } from '../levels/catalogue.ts';
import type { ToyName } from '../stage/toys.ts';
import type { Paper } from '../styles/papers.ts';

export type CourseId = 'physics-1' | 'physics-2' | 'physics-c-mechanics' | 'physics-c-em';

export interface Unit {
  /** Unit number in the College Board course description. */
  number: number;
  /** Short name for the map. */
  name: string;
  /** Full unit name from the course description. */
  official: string;
  /** Share of the multiple-choice score, in percent: [low, high]. */
  weight: [number, number];
  paper: Paper;
  /** The model that stands on this unit's paper on the map. */
  toy: ToyName;
  levels: LevelEntry[];
}

export interface Course {
  id: CourseId;
  name: string;
  official: string;
  units: Unit[];
}
