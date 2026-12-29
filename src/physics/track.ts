import { G } from './constants.ts';

/** A stretch of track. `curvature` is 1/radius, positive when it bends upward. */
export interface Segment {
  length: number;
  curvature: number;
}

export interface TrackPoint {
  x: number;
  y: number;
  /** Direction of travel, in radians from horizontal. Keeps counting past π in a loop. */
  heading: number;
  curvature: number;
}

/**
 * A track in the x-y plane made of straight lines and circular arcs, addressed
 * by distance along it. Lines and arcs have exact formulas, so there is no
 * spline to approximate and the curvature felt by the rider is exact too.
 */
export class Track {
  readonly length: number;
  private readonly starts: (TrackPoint & { s: number; length: number })[] = [];

  constructor(origin: { x: number; y: number; heading: number }, segments: Segment[]) {
    let at = { ...origin };
    let s = 0;
    for (const { length, curvature } of segments) {
      this.starts.push({ ...at, curvature, s, length });
      at = Track.along(at, curvature, length);
      s += length;
    }
    this.length = s;
  }

  at(s: number): TrackPoint {
    const segment = this.starts.findLast((start) => start.s <= s) ?? this.starts[0]!;
    const point = Track.along(segment, segment.curvature, s - segment.s);
    return { ...point, curvature: segment.curvature };
  }

  /** Distance along the track where segment `index` begins. */
  startOf(index: number) {
    return this.starts[index]!.s;
  }

  private static along(from: { x: number; y: number; heading: number }, curvature: number, d: number) {
    if (curvature === 0) {
      return {
        x: from.x + d * Math.cos(from.heading),
        y: from.y + d * Math.sin(from.heading),
        heading: from.heading,
      };
    }
    const heading = from.heading + curvature * d;
    return {
      x: from.x + (Math.sin(heading) - Math.sin(from.heading)) / curvature,
      y: from.y - (Math.cos(heading) - Math.cos(from.heading)) / curvature,
      heading,
    };
  }
}

export interface Rider {
  s: number;
  v: number;
}

/** Slides without friction. Velocity Verlet, which keeps energy steady. */
export function slide(track: Track, rider: Rider, dt: number) {
  rider.v += 0.5 * dt * -G * Math.sin(track.at(rider.s).heading);
  rider.s += rider.v * dt;
  rider.v += 0.5 * dt * -G * Math.sin(track.at(rider.s).heading);
}

/**
 * How hard the track pushes on the rider, as a multiple of the rider's weight.
 * Below zero the track would have to pull, which it can't, so the rider falls.
 */
export function push(point: TrackPoint, v: number) {
  return (v * v * point.curvature) / G + Math.cos(point.heading);
}
