import * as THREE from 'three';
import { kinds, type Force } from '../levels/forces.ts';
import { CHALK, INK } from './props.ts';

const UP = new THREE.Vector3(0, 1, 0);
/** Arrows shorter than this are left out. */
export const SHORTEST = 0.03;

/** A set of vector arrows drawn in one go. Lengths are in metres on screen. */
export class Arrows {
  private readonly shafts: THREE.InstancedMesh;
  private readonly heads: THREE.InstancedMesh;
  private readonly group = new THREE.Group();
  width: number;

  /** With `order`, arrows are drawn on top of everything, highest order last. */
  constructor(parent: THREE.Object3D, color: THREE.ColorRepresentation, capacity: number, width = 0.026, order = 0) {
    this.width = width;
    const material = new THREE.MeshBasicMaterial({ color, depthTest: !order, depthWrite: !order, transparent: order > 0 });
    this.shafts = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 12).translate(0, 0.5, 0), material, capacity);
    this.heads = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 18).translate(0, 0.5, 0), material, capacity);
    for (const mesh of [this.shafts, this.heads]) {
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.renderOrder = order;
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
  add(x: number, y: number, z: number, dx: number, dy: number, grow = 0) {
    const length = Math.hypot(dx, dy);
    const i = this.shafts.count;
    if (length < SHORTEST || i >= this.shafts.instanceMatrix.count) return;

    const head = Math.min(this.width * 6, length * 0.6);
    const thick = this.width + grow;
    const turn = new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(dx / length, dy / length, 0));
    const from = new THREE.Vector3(x - (dx / length) * grow, y - (dy / length) * grow, z);
    const at = (length - head - grow * 0.8) / length;
    const neck = new THREE.Vector3(x + dx * at, y + dy * at, z);
    const matrix = new THREE.Matrix4();
    this.shafts.setMatrixAt(i, matrix.compose(from, turn, new THREE.Vector3(thick, length - head + grow, thick)));
    this.heads.setMatrixAt(i, matrix.compose(neck, turn, new THREE.Vector3(head * 0.42 + grow * 1.5, head + grow * 3, head * 0.42 + grow * 1.5)));
    this.shafts.count = this.heads.count = i + 1;
    this.shafts.instanceMatrix.needsUpdate = this.heads.instanceMatrix.needsUpdate = true;
  }
}

const COLORS = { ink: INK, blue: '#2442bd', red: '#c72f16' };

/** Labelled-style arrows with a white edge, so they read on any paper and over any object. */
export class ForceLayer {
  private readonly edge: Arrows;
  private readonly cores: Record<keyof typeof COLORS, Arrows>;

  constructor(parent: THREE.Object3D, order = 20) {
    const core = (color: keyof typeof COLORS) => new Arrows(parent, COLORS[color], 40, 0.03, order + 1);
    this.edge = new Arrows(parent, CHALK, 120, 0.03, order);
    this.cores = { ink: core('ink'), blue: core('blue'), red: core('red') };
  }

  set visible(on: boolean) {
    for (const set of [this.edge, ...Object.values(this.cores)]) set.visible = on;
  }

  draw(forces: Force[], width = 0.032) {
    for (const set of [this.edge, ...Object.values(this.cores)]) {
      set.clear();
      set.width = width;
    }
    for (const { kind, x, y, by } of forces) {
      this.edge.add(x, y, 0, by[0], by[1], width * 0.75);
      this.cores[kinds[kind].color].add(x, y, 0, by[0], by[1]);
    }
  }
}
