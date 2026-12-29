import type { Level } from './types.ts';

export interface PlayableEntry {
  playable: true;
  id: string;
  title: string;
  /** How many goals the level has, so the map can show progress without loading it. */
  goals: number;
  load: () => Promise<Level>;
}

export interface PlannedEntry {
  playable: false;
  title: string;
  /** One line on what the player does. Enough to start building from. */
  idea: string;
}

export type LevelEntry = PlayableEntry | PlannedEntry;

export const planned = (title: string, idea: string): PlannedEntry => ({ playable: false, title, idea });

/**
 * Every playable level. Courses point at these, so one level can appear in
 * several courses. The code loads only when a level is opened.
 */
export const levels = {
  twoWaysThere: {
    playable: true,
    id: 'two-ways-there',
    title: 'Two ways there',
    goals: 3,
    load: () => import('./two-ways-there.ts').then((module) => module.default),
  },
  allTheWayAround: {
    playable: true,
    id: 'all-the-way-around',
    title: 'All the way around',
    goals: 3,
    load: () => import('./all-the-way-around.ts').then((module) => module.default),
  },
} as const satisfies Record<string, PlayableEntry>;
