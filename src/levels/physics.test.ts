import { describe, expect, it } from 'vitest';
import { impulse as kick } from './area-under-the-hit.ts';
import { loopWork } from './around-the-loop.ts';
import { finalSpin } from './arms-in.ts';
import { idealBank } from './banked-turn.ts';
import { capacity, draft } from './barely-floating.ts';
import { bend } from './bend-it.ts';
import { bounced, leaves } from './bend-the-beam.ts';
import { arcField } from './bend-the-wire.ts';
import { leftOver, photon } from './bright-is-not-enough.ts';
import { imageAt } from './bring-it-into-focus.ts';
import { coast, slowing } from './coast-to-a-stop.ts';
import { collide } from './dead-stop.ts';
import { total } from './dont-trip-it.ts';
import { speedAfter, voltage } from './downhill.ts';
import { lift } from './float-the-wire.ts';
import { BETA, rolling } from './hoop-against-disk.ts';
import { fieldAt } from './inside-the-ball.ts';
import { circles, escapes, lap } from './into-orbit.ts';
import { limit } from './just-before-it-slips.ts';
import { period as pendulum } from './keep-the-beat.ts';
import { balance, rodMass } from './not-in-the-middle.ts';
import { struck } from './off-center-hit.ts';
import { levelDrop, narrowSpeed } from './pinch-the-hose.ts';
import { generator } from './pull-for-light.ts';
import { loudness } from './quiet-spot.ts';
import { valley } from './read-the-valley.ts';
import { power } from './same-hill-less-time.ts';
import { exact, sliced } from './slice-the-rod.ts';
import { gain } from './slide-it-in.ts';
import { steady } from './slow-fall.ts';
import { current, lightsAt } from './slow-to-start.ts';
import { placeAt, speedAt, stops } from './smooth-ride.ts';
import { stoppingForce } from './soft-landing.ts';
import { heightReached } from './spring-into-it.ts';
import { impulse, TIPS } from './stick-or-bounce.ts';
import { spacing } from './stripes-of-light.ts';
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

  it('speed that rises and falls', () => {
    // v = 4t − t²: zero again at 4 s, 4 m/s at the top, and 32 − 64/3 m along.
    expect(stops(4, 1)).toMatchObject({ time: 4, top: 4, far: expect.closeTo(32 / 3, 9) });
    expect(speedAt(4, 1, 2)).toBe(4);
    expect(placeAt(4, 1, 4)).toBeCloseTo(32 / 3, 9);
  });

  it('balance points', () => {
    expect(rodMass(2, 4)).toBe(3);
    expect(balance(3, 3)).toBeCloseTo(0.5, 9);
    expect(balance(1, 4)).toBeCloseTo(0.6, 9);
    expect(balance(0, 5)).toBeCloseTo(2 / 3, 9);
  });

  it('orbits', () => {
    // The space station, about 400 km up, goes 7.67 km/s and takes about 92 minutes.
    expect(circles(400)).toBeCloseTo(7.67, 2);
    expect(lap(400) * 60).toBeCloseTo(92.4, 0);
    // From the ground, escape takes 11.2 km/s.
    expect(escapes(0)).toBeCloseTo(11.19, 2);
    // Geostationary satellites go around once a day.
    expect(lap(35786)).toBeCloseTo(23.93, 1);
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
    // Eight lamps at half an amp and a 12 Ω heater at 10 A.
    expect(total(8, 12)).toBe(14);
    // 10 nC on a 10 cm ball: 8990 N/C at the surface, half of it halfway in, a quarter at twice the radius.
    expect(fieldAt(0, 10, 10)).toBeCloseTo(8990, 6);
    expect(fieldAt(0, 10, 5)).toBeCloseTo(4495, 6);
    expect(fieldAt(0, 10, 20)).toBeCloseTo(2247.5, 6);
    expect(fieldAt(1, 10, 9.9)).toBe(0);
  });

  it('magnetism', () => {
    const [proton, alpha, e] = [1.6726e-27, 6.6447e-27, 1.6022e-19];
    expect(bend(0, 8, 0.21) / ((100 * proton * 8e5) / (e * 0.21))).toBeCloseTo(1, 2);
    expect(bend(1, 8, 0.42) / ((100 * alpha * 8e5) / (2 * e * 0.42))).toBeCloseTo(1, 1);
    // A full loop: µ₀I / 2R.
    expect(arcField(1.5, 5, 360)).toBeCloseTo((4e-7 * Math.PI * 1.5) / 0.1 / 1e-6, 6);
    expect(steady(0, 4, 1)).toBeCloseTo(0.1, 9);
    expect(steady(2, 4, 1)).toBe(Infinity);
    // 0.5 T on 20 cm of wire carrying 4 A.
    expect(lift(0.5, 4)).toBeCloseTo(0.4, 9);
    // 1 T, half a metre, 4 m/s: 2 V. Through 2 Ω that's 1 A, 2 W and half a newton.
    expect(generator(4, 1, 2)).toMatchObject({ emf: 2, current: 1, power: 2, pull: 0.5 });
    // 0.5 kg slowed by 0.25 N per m/s over 0.5 Ω.
    expect(slowing(1, 0.5)).toBeCloseTo(1, 9);
    expect(coast(3, 1, 0.5)).toBeCloseTo(3, 9);
    // 12 V over 6 Ω heads for 2 A, and half of that comes after ln 2 time constants.
    expect(current(3, 6, 0.5)).toBeCloseTo(2 * (1 - Math.exp(-1)), 9);
    expect(lightsAt(3, 6)).toBeCloseTo(0.5 * Math.LN2, 9);
  });

  it('light and sound', () => {
    expect(imageAt(20, 15)).toBeCloseTo(60, 9);
    expect(imageAt(60, 15)).toBeCloseTo(20, 9);
    expect(imageAt(10, 15)).toBeCloseTo(-30, 9);
    expect(loudness(0.5, 340)).toBeCloseTo(0, 9);
    expect(loudness(1, 340)).toBeCloseTo(1, 9);
    expect(photon(400)).toBeCloseTo((6.626e-34 * 2.998e8) / 400e-9 / 1.602e-19, 2);
    expect(leftOver(400, 1)).toBeCloseTo(0.8, 9);
    expect(leaves(30, 1.33)).toBeCloseTo(41.68, 2);
    // Water traps light from about 48.75° on.
    expect(leaves(48, 1.33)).toBeDefined();
    expect(leaves(49, 1.33)).toBeUndefined();
    // Straight through, 2% bounces off water and 4% off glass.
    expect(bounced(0, 1.33)).toBeCloseTo(0.02, 3);
    expect(bounced(0, 1.5)).toBeCloseTo(0.04, 9);
    expect(bounced(60, 1.5)).toBe(1);
    expect(spacing(500, 0.15, 3)).toBeCloseTo(10, 9);
  });
});
