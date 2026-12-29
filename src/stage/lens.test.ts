import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { aim, distanceFor, FOV, type View } from './lens.ts';

const view: View = { x: 3, y: 1, distance: distanceFor(8), atX: 0.1, atY: -0.4, side: -0.3, raise: 0.35, turn: 0, yaw: 0, pitch: 0 };
const see = (settings: View, x: number, y: number, z = 0) => {
  const camera = new PerspectiveCamera(FOV, 1.6, 1, 400);
  aim(camera, settings);
  return new Vector3(x, y, z).project(camera);
};

describe('aim', () => {
  it('puts the target where it was asked to', () => {
    for (const turn of [0, 0.5, 1]) {
      const at = see({ ...view, turn, yaw: 0.8, pitch: 0.4 }, 3, 1);
      expect(at.x).toBeCloseTo(0.1, 6);
      expect(at.y).toBeCloseTo(-0.4, 6);
    }
  });

  it('draws the plane of motion to scale wherever the camera stands', () => {
    const [a, b, c] = [0, 4, 8].map((x) => see(view, x, 1).x) as [number, number, number];
    expect(b - a).toBeCloseTo(c - b, 6);
    // 8 units of height fill the screen, so 1 unit is a quarter of the -1 to 1 range.
    expect(see(view, 3, 2).y - see(view, 3, 1).y).toBeCloseTo(0.25, 6);
  });

  it('leaves that plane still when the camera moves, but not things behind it', () => {
    const moved = { ...view, side: 0.1, raise: 0.2 };
    expect(see(moved, 7, 3).x).toBeCloseTo(see(view, 7, 3).x, 6);
    expect(see(moved, 7, 3).y).toBeCloseTo(see(view, 7, 3).y, 6);
    expect(Math.abs(see(moved, 7, 3, -2).x - see(view, 7, 3, -2).x)).toBeGreaterThan(0.02);
  });
});
