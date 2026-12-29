import { describe, expect, it } from 'vitest';
import { G, rad } from './constants.ts';
import { push, slide, Track } from './track.ts';

const R = 1;
/** Steep ramp, easing arc, flat, one full loop, flat. Lowest point is y = 0. */
function loopTrack() {
  const slope = rad(50);
  const ease = 1.2;
  const drop = 4 - ease * (1 - Math.cos(slope));
  return new Track({ x: 0, y: 4, heading: -slope }, [
    { length: drop / Math.sin(slope), curvature: 0 },
    { length: ease * slope, curvature: 1 / ease },
    { length: 1, curvature: 0 },
    { length: 2 * Math.PI * R, curvature: 1 / R },
    { length: 2, curvature: 0 },
  ]);
}

/** Releases from height `h` and reports the lowest push felt, and where. */
function ride(h: number) {
  const track = loopTrack();
  const rider = { s: (4 - h) / Math.sin(rad(50)), v: 0 };
  const end = track.startOf(4);
  let least = Infinity;
  for (let i = 0; i < 20_000 && rider.s < end; i++) {
    slide(track, rider, 1 / 480);
    if (rider.v < 0) return { outcome: 'stalled' as const, height: track.at(rider.s).y };
    const point = track.at(rider.s);
    const n = push(point, rider.v);
    if (rider.s > track.startOf(3)) least = Math.min(least, n);
    if (n < -0.02) return { outcome: 'fell' as const, height: point.y };
  }
  return { outcome: 'round' as const, least, speed: rider.v };
}

describe('track', () => {
  it('joins up: the loop closes and the flat sits at zero', () => {
    const track = loopTrack();
    const start = track.at(track.startOf(3));
    const end = track.at(track.startOf(4));
    expect(start.y).toBeCloseTo(0, 10);
    expect(end.y).toBeCloseTo(0, 10);
    expect(end.x).toBeCloseTo(start.x, 10);
    expect(track.at(track.startOf(3) + Math.PI * R).y).toBeCloseTo(2 * R, 10);
  });

  it('conserves energy', () => {
    const run = ride(3.5);
    expect(run.outcome).toBe('round');
    if (run.outcome === 'round') expect(run.speed).toBeCloseTo(Math.sqrt(2 * G * 3.5), 2);
  });

  it('needs a release height of 2.5 R to stay on', () => {
    expect(ride(2.5 * R).outcome).toBe('round');
    expect(ride(2.45 * R).outcome).toBe('fell');
    const run = ride(2.5 * R);
    if (run.outcome === 'round') expect(run.least).toBeCloseTo(0, 1);
  });

  it('falls off at (2h + R) / 3', () => {
    const run = ride(2);
    expect(run.outcome).toBe('fell');
    if (run.outcome === 'fell') expect(run.height).toBeCloseTo((2 * 2 + R) / 3, 1);
  });

  it('stalls at the release height when that is below the middle of the loop', () => {
    const run = ride(0.8);
    expect(run.outcome).toBe('stalled');
    if (run.outcome === 'stalled') expect(run.height).toBeCloseTo(0.8, 2);
  });
});
