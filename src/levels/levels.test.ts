import { describe, expect, it } from 'vitest';
import { rad } from '../physics/constants.ts';
import { range } from '../physics/projectile.ts';
import { judge as judgeSled, releasePoint, track } from './all-the-way-around.ts';
import { levels } from './catalogue.ts';
import { judge as judgeShot, type Shot } from './two-ways-there.ts';

const shoot = (speed: number, angle: number): Shot => ({ speed, angle, miss: range(speed, rad(angle)) - 8 });

describe('every playable level', () => {
  it.each(Object.values(levels).map((entry) => [entry.id, entry] as const))('%s matches its catalogue entry', async (_, entry) => {
    const level = await entry.load();
    expect(level.id).toBe(entry.id);
    expect(level.title).toBe(entry.title);
    expect(level.goals).toHaveLength(entry.goals);
    for (const { min, max, start } of level.controls) {
      expect(start).toBeGreaterThanOrEqual(min);
      expect(start).toBeLessThanOrEqual(max);
    }
  });
});

describe('two ways there', () => {
  it('meets nothing on a miss', () => {
    expect(judgeShot(shoot(7.5, 35), [])).toEqual([]);
  });

  it('rewards the partner angle only at the same speed', () => {
    const low = shoot(9.5, 30);
    expect(judgeShot(low, [])).toEqual(['land']);
    expect(judgeShot(shoot(9.5, 60), [low])).toContain('other-angle');
    expect(judgeShot(shoot(9.5, 31), [low])).not.toContain('other-angle');
    expect(judgeShot(shoot(10.5, 67), [low])).not.toContain('other-angle');
  });

  it('can be finished at the slowest speed, but only near 45 degrees', () => {
    expect(judgeShot(shoot(8.8, 45), [])).toContain('slowest');
    expect(judgeShot(shoot(8.8, 35), [])).toEqual([]);
    expect(judgeShot(shoot(8.5, 45), [])).toEqual([]);
  });
});

describe('all the way around', () => {
  it('releases the sled at the height on the slider', () => {
    for (const h of [0.5, 1.8, 2.5, 4]) expect(track.at(releasePoint(h)).y).toBeCloseTo(h, 10);
  });

  it('ignores mass except for the last goal', () => {
    expect(judgeSled({ height: 3, mass: 4 }, true)).toEqual(['around']);
    expect(judgeSled({ height: 2.5, mass: 1 }, true)).toEqual(['around', 'lowest']);
    expect(judgeSled({ height: 2.5, mass: 3 }, true)).toEqual(['around', 'lowest', 'heavy']);
    expect(judgeSled({ height: 2.5, mass: 3 }, false)).toEqual([]);
  });
});
