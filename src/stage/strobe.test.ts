import * as THREE from 'three';
import { expect, test } from 'vitest';
import { Strobe } from './strobe.ts';

test('the line keeps up with a long trip from end to end', () => {
  const parent = new THREE.Group();
  const strobe = new Strobe(parent, new THREE.Mesh(new THREE.SphereGeometry(0.1), new THREE.MeshStandardMaterial()), new THREE.Color());
  strobe.begin();
  // Four seconds at the physics clock's own pace, over 30 metres.
  const ticks = 4 * 480;
  for (let i = 0; i <= ticks; i++) strobe.follow(i / 480, new THREE.Vector3((30 * i) / ticks, 0));

  const line = (parent.children as THREE.InstancedMesh[]).find(({ name, count }) => name === 'path' && count)!;
  const matrix = new THREE.Matrix4();
  line.getMatrixAt(line.count - 1, matrix);
  expect(new THREE.Vector3().setFromMatrixPosition(matrix).x).toBeGreaterThan(29.9);
});
