import { physics1 } from './physics-1.ts';
import { physics2 } from './physics-2.ts';
import { physicsCEM } from './physics-c-em.ts';
import { physicsCMechanics } from './physics-c-mechanics.ts';
import type { Course } from './types.ts';

export const courses: Course[] = [physics1, physics2, physicsCMechanics, physicsCEM];

export const findCourse = (id: string) => courses.find((course) => course.id === id);

/** The unit a level sits in, for a given course. */
export function findLevel(course: Course, levelId: string) {
  for (const unit of course.units) {
    for (const level of unit.levels) {
      if (level.playable && level.id === levelId) return { unit, level };
    }
  }
  return undefined;
}
