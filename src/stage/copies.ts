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

/** One flash of the strobe on one object: when in the run, and where. */
export interface Flash {
  t: number;
  object: number;
  pose: Pose;
  /** Whether it leaves a whole copy. Where there's no room for one, it leaves a dot. */
  copy: boolean;
}

/**
 * Chooses which moments of a run leave a mark. The time between flashes is always
 * equal, because the spacing is the physics. Slow or large objects get a longer
 * time between copies, a whole number of `every`, so they don't melt into one
 * shape. The flashes in between leave dots, unless those would melt too.
 *
 * Where no time is long enough, such as an object turning back over its own path,
 * a dot takes the place of any copy that would sit on top of another. The first
 * copy waits until it's `clear` of anything still moving through that spot.
 */
export function pickFlashes(posesAt: (t: number) => (Pose | undefined)[], end: Pose[], time: number, every: number, dot = 0, clear: (t: number) => boolean = () => true): Flash[] {
  const ticks = Math.floor(time / every + 1e-6);
  const poses = Array.from({ length: ticks + 1 }, (_, tick) => posesAt(tick * every));
  // The object itself marks the end of the run, so nothing else goes there.
  const atEnd = poses.map((row) => row.map((pose) => pose && end.some((last) => overlaps(last, pose))));

  const isClear = poses.map((_, tick) => clear(tick * every));
  const first = Math.max(0, isClear.indexOf(true));

  let best = { skip: 1, merged: Infinity };
  for (let skip = 1; skip <= Math.max(1, Math.min(12, ticks / 2)) && best.merged > 0; skip++) {
    let merged = 0;
    for (let tick = first + skip; tick <= ticks; tick += skip) {
      poses[tick]!.forEach((pose, object) => {
        const before = poses[tick - skip]![object];
        if (!pose || !before || atEnd[tick]![object]) return;
        // Standing still isn't merging: the copies would be in the same place.
        if (before.center.distanceTo(pose.center) > 0.02 * pose.radius && overlaps(before, pose)) merged++;
      });
    }
    if (merged < best.merged) best = { skip, merged };
  }

  const beat = dotBeat(poses, best.skip, dot);
  const flashes: Flash[] = [];
  for (let tick = first % beat; tick <= ticks; tick += beat) {
    poses[tick]!.forEach((pose, object) => {
      if (!pose) return;
      const t = tick * every;
      const copy = tick >= first && (tick - first) % best.skip === 0 && isClear[tick]! && !atEnd[tick]![object] && !flashes.some((flash) => flash.copy && flash.t !== t && overlaps(flash.pose, pose));
      flashes.push({ t, object, pose, copy });
    });
  }
  return flashes;
}

/** The shortest time between dots, in ticks, that fits evenly between copies and leaves most dots clear of each other. */
function dotBeat(poses: (Pose | undefined)[][], skip: number, dot: number) {
  for (let beat = 1; beat < skip; beat++) {
    if (skip % beat) continue;
    const gaps: number[] = [];
    for (let tick = beat; tick < poses.length; tick += beat) {
      poses[tick]!.forEach((pose, object) => {
        const before = poses[tick - beat]![object];
        if (pose && before) gaps.push(pose.center.distanceTo(before.center));
      });
    }
    gaps.sort((a, b) => a - b);
    if (gaps.length && gaps[Math.floor(gaps.length / 3)]! > dot * 3) return beat;
  }
  return skip;
}
