import * as THREE from 'three';

/** Where one object is at one flash, and how big it is. */
export interface Pose {
  matrix: THREE.Matrix4;
  center: THREE.Vector3;
  /** Half the object's box along each of its own axes, turned to face the world. */
  sides: THREE.Vector3[];
  radius: number;
}

export function poseOf({ geometry }: THREE.Mesh, matrix: THREE.Matrix4): Pose {
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  if (!geometry.boundingSphere) geometry.computeBoundingSphere();
  const box = geometry.boundingBox!;
  const half = box.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  return {
    matrix: matrix.clone(),
    center: box.getCenter(new THREE.Vector3()).applyMatrix4(matrix),
    sides: [half.x, half.y, half.z].map((length, i) => new THREE.Vector3().setFromMatrixColumn(matrix, i).multiplyScalar(length)),
    radius: geometry.boundingSphere!.radius * matrix.getMaxScaleOnAxis(),
  };
}

const reach = (pose: Pose, way: THREE.Vector3) => Math.min(pose.radius, pose.sides.reduce((sum, side) => sum + Math.abs(side.dot(way)), 0));
const gap = new THREE.Vector3();
const way = new THREE.Vector3();

/** Copies need some air between them. Two that only just touch still read as one shape. */
const AIR = 1.15;

/** Whether two copies are too close to read as two things. They aren't if there's a clear gap along any of these lines. */
export function overlaps(a: Pose, b: Pose) {
  gap.subVectors(b.center, a.center);
  if (gap.length() < 1e-6) return true;
  return [gap, ...a.sides, ...b.sides].every((line) => {
    way.copy(line).normalize();
    return Math.abs(gap.dot(way)) < (reach(a, way) + reach(b, way)) * AIR;
  });
}

/** One copy to leave behind: which object, when in the run, and where. */
export interface Copy {
  t: number;
  object: number;
  pose: Pose;
}

/**
 * Chooses which moments of a run leave a copy. The time between flashes is always
 * equal, because the spacing is the physics. Slow or large objects get a longer
 * time, a whole number of `every`, so their copies don't melt into one shape.
 *
 * Where no time is long enough, such as an object turning back over its own path,
 * the copies that would sit on top of others are left out.
 */
export function pickCopies(posesAt: (t: number) => (Pose | undefined)[], end: Pose[], time: number, every: number): Copy[] {
  const ticks = Math.floor(time / every + 1e-6);
  const poses = Array.from({ length: ticks + 1 }, (_, tick) => posesAt(tick * every));
  // The object itself marks the end of the run, so nothing else goes there.
  const atEnd = poses.map((row) => row.map((pose) => pose && end.some((last) => overlaps(last, pose))));

  let best = { skip: 1, merged: Infinity };
  for (let skip = 1; skip <= Math.max(1, Math.min(12, ticks / 2)) && best.merged > 0; skip++) {
    let merged = 0;
    for (let tick = skip; tick <= ticks; tick += skip) {
      poses[tick]!.forEach((pose, object) => {
        const before = poses[tick - skip]![object];
        if (!pose || !before || atEnd[tick]![object]) return;
        // Standing still isn't merging: the copies would be in the same place.
        if (before.center.distanceTo(pose.center) > 0.02 * pose.radius && overlaps(before, pose)) merged++;
      });
    }
    if (merged < best.merged) best = { skip, merged };
  }

  const copies: Copy[] = [];
  for (let tick = 0; tick <= ticks; tick += best.skip) {
    poses[tick]!.forEach((pose, object) => {
      if (!pose || atEnd[tick]![object] || copies.some((copy) => copy.t !== tick * every && overlaps(copy.pose, pose))) return;
      copies.push({ t: tick * every, object, pose });
    });
  }
  return copies;
}
