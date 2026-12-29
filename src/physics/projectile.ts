import { G } from './constants.ts';

export interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export function launch(speed: number, angle: number, x = 0, y = 0): Body {
  return { x, y, vx: speed * Math.cos(angle), vy: speed * Math.sin(angle) };
}

/** Free flight. Exact for constant acceleration, so step size adds no error. */
export function fall(body: Body, dt: number) {
  body.x += body.vx * dt;
  body.y += body.vy * dt - 0.5 * G * dt * dt;
  body.vy -= G * dt;
}

/** Distance covered by the time the body is back at launch height. */
export function range(speed: number, angle: number) {
  return (speed * speed * Math.sin(2 * angle)) / G;
}

export function peakHeight(speed: number, angle: number) {
  return (speed * Math.sin(angle)) ** 2 / (2 * G);
}

/** Slowest launch that covers `distance` on level ground (at 45°). */
export function slowestSpeedFor(distance: number) {
  return Math.sqrt(G * distance);
}
