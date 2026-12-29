import { describe, expect, it } from 'vitest';
import { impulse as kick } from './area-under-the-hit.ts';
import { loopWork } from './around-the-loop.ts';
import { finalSpin } from './arms-in.ts';
import { idealBank } from './banked-turn.ts';
import { capacity, draft } from './barely-floating.ts';
import { bend } from './bend-it.ts';
import { arcField } from './bend-the-wire.ts';
import { leftOver, photon } from './bright-is-not-enough.ts';
import { imageAt } from './bring-it-into-focus.ts';
import { collide } from './dead-stop.ts';
import { speedAfter, voltage } from './downhill.ts';
import { BETA, rolling } from './hoop-against-disk.ts';
import { limit } from './just-before-it-slips.ts';
import { period as pendulum } from './keep-the-beat.ts';
import { struck } from './off-center-hit.ts';
import { levelDrop, narrowSpeed } from './pinch-the-hose.ts';
import { loudness } from './quiet-spot.ts';
import { valley } from './read-the-valley.ts';
import { power } from './same-hill-less-time.ts';
import { exact, sliced } from './slice-the-rod.ts';
import { gain } from './slide-it-in.ts';
import { steady } from './slow-fall.ts';
import { stoppingForce } from './soft-landing.ts';
import { heightReached } from './spring-into-it.ts';
import { impulse, TIPS } from './stick-or-bounce.ts';
import { falling, terminal } from './terminal.ts';
import { forceAt } from './thread-the-field.ts';
import { powers } from './three-equal-lamps.ts';
import { timeConstant } from './time-it.ts';
import { period as spring } from './two-springs.ts';
import { atwood } from './uneven-pulley.ts';
import { NEEDED, torque } from './where-to-push.ts';
import { jetSpeed, reach } from './which-hole-wins.ts';

// Every number here was worked out by hand or from the constants of nature, not copied from the code.

describe('mechanics', () => {
  it('forces', () => {
    expect(limit(1)).toBeCloseTo(45, 6);
    // 3 kg against 1 kg: (3 - 1) * 9.8 / 4 = 4.9.
    expect(atwood(3, 1).a).toBeCloseTo(4.9, 6);
    expect(atwood(3, 1).tension).toBeCloseTo(14.7, 6);
    // 3 m/s on a 2.4 m curve: tan θ = 9 / 23.52.
    expect(idealBank(3)).toBeCloseTo(20.94, 2);
    expect(terminal(0.5, 1)).toBeCloseTo(4.9, 6);
    // One time constant in, speed is 63.2% of the way up. Early on it's plain free fall.
    expect(falling(0.5, 1, 0.5).v).toBeCloseTo(4.9 * 0.63212, 4);
    expect(falling(0.5, 1, 0.01).d).toBeCloseTo(0.5 * 9.8 * 0.0001, 5);
  });

  it('energy', () => {
    // 400 N/m squeezed 30 cm stores 18 J, which lifts 1.5 kg by 1.2245 m.
    expect(heightReached(400, 0.3, 1.5)).toBeCloseTo(1.2245, 4);
    expect(power(4, 1)).toBeCloseTo(19.6, 6);
    for (const x of [0.7, 3.1, 5, 6.9]) expect(valley(x, 1.6).slope).toBeCloseTo((valley(x + 1e-5, 1.6).y - valley(x - 1e-5, 1.6).y) / 2e-5, 4);
    for (const joint of [2.2, 5.6]) expect(valley(joint - 1e-9, 1.6).y).toBeCloseTo(valley(joint + 1e-9, 1.6).y, 6);
  });

  it('momentum', () => {
    for (const [m2, e] of [[2, 1], [4, 0.5], [6, 0], [0.5, 0.35]] as const) {
      const { v1, v2 } = collide(2, m2, 3, e);
      expect(2 * v1 + m2 * v2).toBeCloseTo(6, 9);
      expect(v2 - v1).toBeCloseTo(3 * e, 9);
    }
    // Falls 3 m, stops in 0.2 m: 16 times its weight.
    expect(stoppingForce(0.6, 3, 0.2)).toBeCloseTo(9.6, 9);
    expect(impulse(4, 0.8)).toBeCloseTo(3.6, 9);
    expect(TIPS).toBeCloseTo(3.5, 1);
    expect([0, 1, 2].map((shape) => kick(100, 20, shape))).toEqual([2, 1, expect.closeTo(1.2732, 4)]);
  });

  it('rotation', () => {
    expect(NEEDED).toBeCloseTo(23.52, 6);
    expect(torque(34, 1.2, 45)).toBeCloseTo(28.85, 2);
    expect(BETA.map(rolling)).toEqual([expect.closeTo(1.812, 3), expect.closeTo(1.691, 3), expect.closeTo(1.268, 3)]);
    // 1.28 kg·m² drops to 0.425, so 2 rad/s becomes 6.02.
    expect(finalSpin(1, 0.25)).toBeCloseTo(6.024, 3);
    // Four slices about the end: 0.3 * (0.125² + 0.375² + 0.625² + 0.875²).
    expect(sliced(4, 0)).toBeCloseTo(0.39375, 9);
    expect(exact(0)).toBeCloseTo(0.4, 9);
    expect(exact(0.5)).toBeCloseTo(0.1, 9);
    expect(struck(1 / 6, 1.5).far).toBeCloseTo(0, 9);
    expect(struck(0.5, 1)).toMatchObject({ slide: 1, spin: 6, far: -2 });
  });

  it('oscillations and fluids', () => {
    expect(pendulum(0.99)).toBeCloseTo(2, 1);
    expect(pendulum(0.99) / pendulum(0.2475)).toBeCloseTo(2, 9);
    expect(spring(1, 40)).toBeCloseTo(0.9935, 4);
    expect(capacity(0.3, 1000)).toBeCloseTo(16, 9);
    expect(draft(12, 0.3, 1000)).toBeCloseTo(0.1, 9);
    expect(reach(1, 2)).toBeCloseTo(2, 9);
    expect(reach(1.6, 2)).toBeCloseTo(reach(0.4, 2), 9);
    expect(jetSpeed(1)).toBeCloseTo(4.427, 3);
    expect(narrowSpeed(0.6, 2)).toBeCloseTo(2.4, 9);
    expect(levelDrop(0.6, 2)).toBeCloseTo(27.55, 2);
  });
});

describe('heat, light and electricity', () => {
  it('heat', () => expect(loopWork(250, 100, 3)).toBe(300));

  it('charge and circuits', () => {
    // Coulomb's law with 1 µC and 1 µC, a metre apart.
    expect(forceAt(1, 1)).toBeCloseTo(8.99e9 * 1e-12, 4);
    expect(powers(2, 2.5, 9)).toEqual([expect.closeTo(3.6, 9), expect.closeTo(3.6, 9), expect.closeTo(3.6, 9)]);
    expect(powers(1, 10, 9)[0]).toBeCloseTo(8.1, 9);
    expect(powers(0, 10, 9)[0]).toBeCloseTo(0.9, 9);
    // 2 µC through 1000 V gains 2 mJ, which is 2 m/s for one gram.
    expect(speedAfter(2, 1000)).toBeCloseTo(2, 9);
    expect(voltage(0.25, 900, 0)).toBeCloseTo(600, 9);
    expect(gain(4, 0.5)).toBe(2.5);
    expect(timeConstant(100, 20)).toBe(2);
  });

  it('magnetism', () => {
    const [proton, alpha, e] = [1.6726e-27, 6.6447e-27, 1.6022e-19];
    expect(bend(0, 8, 0.21) / ((100 * proton * 8e5) / (e * 0.21))).toBeCloseTo(1, 2);
    expect(bend(1, 8, 0.42) / ((100 * alpha * 8e5) / (2 * e * 0.42))).toBeCloseTo(1, 1);
    // A full loop: µ₀I / 2R.
    expect(arcField(1.5, 5, 360)).toBeCloseTo((4e-7 * Math.PI * 1.5) / 0.1 / 1e-6, 6);
    expect(steady(0, 4, 1)).toBeCloseTo(0.1, 9);
    expect(steady(2, 4, 1)).toBe(Infinity);
  });

  it('light and sound', () => {
    expect(imageAt(20, 15)).toBeCloseTo(60, 9);
    expect(imageAt(60, 15)).toBeCloseTo(20, 9);
    expect(imageAt(10, 15)).toBeCloseTo(-30, 9);
    expect(loudness(0.5, 340)).toBeCloseTo(0, 9);
    expect(loudness(1, 340)).toBeCloseTo(1, 9);
    expect(photon(400)).toBeCloseTo((6.626e-34 * 2.998e8) / 400e-9 / 1.602e-19, 2);
    expect(leftOver(400, 1)).toBeCloseTo(0.8, 9);
  });
});
