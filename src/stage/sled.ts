import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { painted } from './parts.ts';
import { BRASS } from './props.ts';

/** A sled with a wooden peg rider, so which way up it is reads at a glance. */
export function sledWithRider() {
  const rails = [-0.1, 0.1].flatMap((z): [THREE.BufferGeometry, string][] => [
    [new RoundedBoxGeometry(0.42, 0.045, 0.035, 3, 0.016).translate(0.01, -0.075, z), BRASS],
    [new THREE.TorusGeometry(0.055, 0.016, 10, 20, Math.PI * 0.8).rotateZ(-Math.PI / 2).translate(0.215, -0.02, z), BRASS],
  ]);
  // Origin is the point the physics tracks, 0.1 above the bed of the track.
  return painted([
    [new RoundedBoxGeometry(0.4, 0.09, 0.27, 5, 0.042).translate(0, -0.01, 0), '#f0654a'],
    [new RoundedBoxGeometry(0.07, 0.17, 0.27, 5, 0.034).translate(-0.17, 0.05, 0), '#f0654a'],
    ...rails,
    [new THREE.CylinderGeometry(0.052, 0.085, 0.17, 28).translate(-0.05, 0.115, 0), '#2442bd'],
    [new THREE.TorusGeometry(0.053, 0.02, 12, 28).rotateX(Math.PI / 2).translate(-0.05, 0.198, 0), '#ffffff'],
    [new THREE.SphereGeometry(0.075, 28, 20).translate(-0.05, 0.268, 0), '#f2cf9d'],
  ]);
}
