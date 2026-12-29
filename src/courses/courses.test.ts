import { describe, expect, it } from 'vitest';
import { levels } from '../levels/catalogue.ts';
import { courses, findCourse, findLevel } from './index.ts';

describe('courses', () => {
  it('has unique course ids and unit numbers', () => {
    expect(new Set(courses.map((course) => course.id)).size).toBe(courses.length);
    for (const course of courses) {
      const numbers = course.units.map((unit) => unit.number);
      expect(new Set(numbers).size).toBe(numbers.length);
    }
  });

  it('has weights whose ranges can add up to 100%', () => {
    for (const { id, units } of courses) {
      const low = units.reduce((sum, unit) => sum + unit.weight[0], 0);
      const high = units.reduce((sum, unit) => sum + unit.weight[1], 0);
      expect(low, id).toBeLessThanOrEqual(100);
      expect(high, id).toBeGreaterThanOrEqual(100);
    }
  });

  it('gives every unit something to play or plan', () => {
    for (const course of courses) {
      for (const unit of course.units) expect(unit.levels.length, unit.name).toBeGreaterThan(0);
    }
  });

  it('puts every playable level in at least one course', () => {
    for (const level of Object.values(levels)) {
      expect(courses.some((course) => findLevel(course, level.id)), level.id).toBe(true);
    }
  });

  it('returns undefined for unknown ids', () => {
    expect(findCourse('chemistry')).toBeUndefined();
    expect(findLevel(courses[0]!, 'nope')).toBeUndefined();
  });
});
