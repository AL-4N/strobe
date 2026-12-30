import * as THREE from 'three';
import { FieldBoard } from './field.ts';
import { along, Beads, block, COBALT, COPPER, flat, Link, painted, v } from './parts.ts';
import { BRASS, INK, metal, paint, prop } from './props.ts';
import type { Stage } from './stage.ts';

/**
 * A copper rod sliding along two rails in a magnetic field that points away from
 * you. The rails are joined at the left by whatever the level puts there.
 */
export class Rails {
  readonly rod: THREE.Mesh;
  readonly middle: number;
  private readonly board: FieldBoard;
  private readonly flow = new Beads(70, 0.055, flat(COBALT));
  private readonly ends: { load: number; low: number; high: number };

  constructor(stage: Stage, { from, to, load, low = 1.15, high = 3.45 }: { from: number; to: number; load: number; low?: number; high?: number }) {
    this.ends = { load, low, high };
    this.middle = (low + high) / 2;
    this.board = new FieldBoard(to - from, high - low + 1, (from + to) / 2, this.middle, -0.5);
    const brass = metal(BRASS);
    const copper = metal(COPPER);
    const wire = (a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material) => {
      const link = new Link(radius, material);
      link.set(a, b);
      return link.mesh;
    };
    this.rod = painted([
      [new THREE.CapsuleGeometry(0.075, high - low + 0.25, 8, 28), COPPER],
      ...[-1, 1].map((side): [THREE.BufferGeometry, string] => [new THREE.CylinderGeometry(0.13, 0.13, 0.16, 32).translate(0, (side * (high - low)) / 2, 0), INK]),
    ]);
    this.rod.position.y = this.middle;
    stage.props.add(
      this.board.group, this.rod, this.flow.mesh,
      ...[low, high].flatMap((y) => [wire(v(from, y), v(to, y), 0.055, brass), wire(v(from, y), v(load, y), 0.04, copper), wire(v(load, y), v(load, this.middle + (y > this.middle ? 0.55 : -0.55)), 0.04, copper), prop(new THREE.SphereGeometry(0.06, 20, 14), copper, load, y)]),
      ...[from + 0.4, to - 0.4].map((x) => block(0.14, low, 0.6, paint(INK), x, low / 2 - 0.05, -0.4)),
    );
  }

  /** `x` is where the rod is, `field` runs 0 to 1, and `gone` is how far the charge has moved. */
  draw(x: number, field: number, gone: number, crowd: number) {
    this.rod.position.x = x;
    this.board.show(field);
    const { load, low, high } = this.ends;
    // Up the rod, back along the top rail and down through the load.
    const loop = [v(x, low), v(x, high), v(load, high), v(load, low), v(x, low)];
    const length = 2 * (high - low + x - load);
    const count = Math.min(70, Math.round(crowd * 34));
    for (let i = 0; i < 70; i++) {
      const { x: px, y: py } = along(loop, (i / Math.max(1, count)) * length + gone);
      const inLoad = Math.abs(px - load) < 0.05 && Math.abs(py - this.middle) < 0.6;
      this.flow.put(i, px, py, 0.13, i < count && !inLoad ? 1 : 0);
    }
  }
}
