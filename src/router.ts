import { courses, findCourse, findLevel } from './courses/index.ts';
import type { Course, Unit } from './courses/types.ts';
import type { PlayableEntry } from './levels/catalogue.ts';

export type Route =
  | { screen: 'rack'; course: Course; lost?: boolean }
  | { screen: 'play'; course: Course; unit: Unit; level: PlayableEntry };

export const rackPath = (course: Course) => `/${course.id}`;
export const levelPath = (course: Course, level: PlayableEntry) => `/${course.id}/${level.id}`;

/** `/`, `/<course>` or `/<course>/<level>`. Anything else opens the map and says so. */
export function match(path: string): Route {
  const home = courses[0]!;
  const [courseId, levelId, ...rest] = path.split('/').filter(Boolean);
  if (!courseId) return { screen: 'rack', course: home };

  const course = findCourse(courseId);
  if (!course) return { screen: 'rack', course: home, lost: true };
  if (!levelId) return { screen: 'rack', course };

  const found = findLevel(course, levelId);
  if (!found?.level.playable || rest.length) return { screen: 'rack', course, lost: true };
  return { screen: 'play', course, unit: found.unit, level: found.level };
}
