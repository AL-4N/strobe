import { describe, expect, it } from 'vitest';
import { G, rad } from './constants.ts';
import { fall, launch, peakHeight, range, slowestSpeedFor } from './projectile.ts';

function fly(speed: number, degrees: number, step: number) {
  const body = launch(speed, rad(degrees));
  let peak = 0;
  let before = { ...body };
  do {
    before = { ...body };
    fall(body, step);
    peak = Math.max(peak, body.y);
  } while (body.y > 0);
  const part = before.y / (before.y - body.y);
  return { distance: before.x + part * (body.x - before.x), peak };
}

describe('projectile', () => {
  it('lands where the range equation says', () => {
    for (const degrees of [15, 30, 45, 60, 75]) {
      expect(fly(9, degrees, 1 / 480).distance).toBeCloseTo(range(9, rad(degrees)), 3);
    }
  });

  it('peaks where the energy argument says', () => {
    expect(fly(9, 60, 1 / 480).peak).toBeCloseTo(peakHeight(9, rad(60)), 3);
  });

  it('covers the same distance at complementary angles', () => {
    expect(range(10, rad(25))).toBeCloseTo(range(10, rad(65)), 10);
  });

  it('needs the least speed at 45 degrees', () => {
    const v = slowestSpeedFor(8);
    expect(range(v, rad(45))).toBeCloseTo(8, 10);
    expect(range(v, rad(44))).toBeLessThan(8);
    expect(range(v, rad(46))).toBeLessThan(8);
    expect(v).toBeCloseTo(Math.sqrt(8 * G), 10);
  });
});
