import * as THREE from 'three';
import { expect, it } from 'vitest';
import { pickFlashes, poseOf } from './copies.ts';

const ball = new THREE.Mesh(new THREE.SphereGeometry(0.25));
const at = (y: number) => [poseOf(ball, new THREE.Matrix4().makeTranslation(0, y, 0))];
const flashes = (path: (t: number) => number, time: number, every: number) => pickFlashes((t) => at(path(t)), at(path(time)), time, every, 0.05);
const heights = (...run: Parameters<typeof flashes>) => flashes(...run).filter(({ copy }) => copy).map(({ t, pose }) => [t, pose.center.y]);

it('waits longer between copies until a falling ball clears itself, and keeps the times equal', () => {
  // From rest it falls 4.9t², so it needs 0.32 s to drop its own width. That's four steps of 0.1.
  const copies = heights((t) => -4.9 * t * t, 1.3, 0.1);
  expect(copies.map(([t]) => t)).toEqual([0, 0.4, 0.8, 1.2].map((t) => expect.closeTo(t, 9)));
  expect(copies.map(([, y]) => y)).toEqual([0, -0.784, -3.136, -7.056].map((y) => expect.closeTo(y, 6)));
});

it('uses the shortest time when the object is quick', () => {
  expect(heights((t) => 10 * t, 1, 0.1)).toHaveLength(10);
});

it('leaves nothing on top of an object that never moved', () => {
  expect(heights(() => 0, 1, 0.1)).toEqual([]);
});

it('does not cover the way out on the way back', () => {
  const copies = heights((t) => 3 - Math.abs(3 - 3 * t), 2, 0.2).map(([, y]) => y!);
  expect(new Set(copies.map((y) => y.toFixed(3))).size).toBe(copies.length);
});

it('marks the flashes between copies with dots, still at equal times', () => {
  const marks = flashes((t) => -4.9 * t * t, 1.3, 0.1);
  const times = marks.map(({ t }) => t);
  const beat = times[1]! - times[0]!;
  times.forEach((t, i) => expect(t).toBeCloseTo(i * beat, 9));
  expect(marks.some(({ copy }) => !copy)).toBe(true);
  expect(0.4 / beat).toBeCloseTo(Math.round(0.4 / beat), 9);
});

it('leaves out dots that would run together', () => {
  const marks = flashes((t) => t, 5, 0.1);
  for (let i = 1; i < marks.length; i++) expect(marks[i]!.pose.center.distanceTo(marks[i - 1]!.pose.center)).toBeGreaterThan(0.1);
});
