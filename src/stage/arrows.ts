import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);

/** A set of vector arrows drawn in one go. Lengths are in metres on screen. */
export class Arrows {
  private readonly shafts: THREE.InstancedMesh;
  private readonly heads: THREE.InstancedMesh;
  private readonly group = new THREE.Group();
  private readonly width: number;

  constructor(parent: THREE.Object3D, color: THREE.ColorRepresentation, capacity: number, width = 0.026) {
    this.width = width;
    const material = new THREE.MeshBasicMaterial({ color });
    this.shafts = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 12).translate(0, 0.5, 0), material, capacity);
    this.heads = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 18).translate(0, 0.5, 0), material, capacity);
    for (const mesh of [this.shafts, this.heads]) {
      mesh.count = 0;
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
    parent.add(this.group);
  }

  set visible(on: boolean) {
    this.group.visible = on;
  }

  clear() {
    this.shafts.count = this.heads.count = 0;
  }

  /** Too short to read is left out, which is also right for a vector of about zero. */
  add(x: number, y: number, z: number, dx: number, dy: number) {
    const length = Math.hypot(dx, dy);
    const i = this.shafts.count;
    if (length < 0.03 || i >= this.shafts.instanceMatrix.count) return;

    const head = Math.min(this.width * 6, length * 0.6);
    const turn = new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(dx / length, dy / length, 0));
    const from = new THREE.Vector3(x, y, z);
    const neck = new THREE.Vector3(x + (dx * (length - head)) / length, y + (dy * (length - head)) / length, z);
    const matrix = new THREE.Matrix4();
    this.shafts.setMatrixAt(i, matrix.compose(from, turn, new THREE.Vector3(this.width, length - head, this.width)));
    this.heads.setMatrixAt(i, matrix.compose(neck, turn, new THREE.Vector3(head * 0.42, head, head * 0.42)));
    this.shafts.count = this.heads.count = i + 1;
    this.shafts.instanceMatrix.needsUpdate = this.heads.instanceMatrix.needsUpdate = true;
  }
}
