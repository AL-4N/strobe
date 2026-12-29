import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BRASS, paint, prop } from './props.ts';

/**
 * A sled with a wooden peg rider, so which way up it is reads at a glance. It is
 * one mesh with painted vertices, because the strobe trail copies single meshes.
 */
export function sledWithRider() {
  const parts: THREE.BufferGeometry[] = [];
  const add = (geometry: THREE.BufferGeometry, color: string) => {
    const part = geometry.index ? geometry.toNonIndexed() : geometry;
    const { r, g, b } = new THREE.Color(color);
    const count = part.getAttribute('position').count;
    part.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: count }, () => [r, g, b]).flat(), 3));
    parts.push(part);
  };

  // Origin is the point the physics tracks, 0.1 above the bed of the track.
  add(new RoundedBoxGeometry(0.4, 0.09, 0.27, 5, 0.042).translate(0, -0.01, 0), '#f0654a');
  add(new RoundedBoxGeometry(0.07, 0.17, 0.27, 5, 0.034).translate(-0.17, 0.05, 0), '#f0654a');
  for (const z of [-0.1, 0.1]) {
    add(new RoundedBoxGeometry(0.42, 0.045, 0.035, 3, 0.016).translate(0.01, -0.075, z), BRASS);
    add(new THREE.TorusGeometry(0.055, 0.016, 10, 20, Math.PI * 0.8).rotateZ(-Math.PI / 2).translate(0.215, -0.02, z), BRASS);
  }
  add(new THREE.CylinderGeometry(0.052, 0.085, 0.17, 28).translate(-0.05, 0.115, 0), '#2442bd');
  add(new THREE.TorusGeometry(0.053, 0.02, 12, 28).rotateX(Math.PI / 2).translate(-0.05, 0.198, 0), '#ffffff');
  add(new THREE.SphereGeometry(0.075, 28, 20).translate(-0.05, 0.268, 0), '#f2cf9d');

  const material = paint('#ffffff', 0.3);
  material.vertexColors = true;
  const mesh = prop(mergeGeometries(parts), material);
  for (const part of parts) part.dispose();
  return mesh;
}
