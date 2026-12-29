import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BRASS, CHALK, flash, INK, metal, paint, post, prop, STEEL, wood } from './props.ts';
import type { Stage } from './stage.ts';

export const TOMATO = '#f0654a';
export const COBALT = '#3c5fd8';
export const GREEN = '#17594f';
export const COPPER = '#c9744a';
const FONT = '"Gabarito Variable", sans-serif';
const UP = new THREE.Vector3(0, 1, 0);

export const v = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);
export const ball = (radius: number, material: THREE.Material, x = 0, y = 0, z = 0) =>
  prop(new THREE.SphereGeometry(radius, 40, 28), material, x, y, z);
export const block = (w: number, h: number, d: number, material: THREE.Material, x = 0, y = 0, z = 0) =>
  prop(new RoundedBoxGeometry(w, h, d, 4, Math.min(w, h, d) * 0.18), material, x, y, z);
export const disc = (radius: number, height: number, material: THREE.Material, x = 0, y = 0, z = 0) =>
  prop(new THREE.CylinderGeometry(radius, radius, height, 64), material, x, y, z);
export const tube = (points: THREE.Vector3[], radius: number, material: THREE.Material, closed = false) =>
  prop(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed), 140, radius, 14, closed), material);
export const rod = (from: THREE.Vector3, to: THREE.Vector3, radius: number, material: THREE.Material) => {
  const link = new Link(radius, material);
  link.set(from, to);
  return link.mesh;
};
export const glass = (color = '#ffffff', opacity = 0.24) =>
  new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity, roughness: 0.04, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
/** Glass and light shouldn't cast a solid shadow. */
export const clear = <M extends THREE.Mesh>(mesh: M) => {
  mesh.castShadow = false;
  return mesh;
};
/** A flat color that ignores the lights, for beams, field lines and marks. */
export const flat = (color: THREE.ColorRepresentation, opacity = 1) =>
  new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1, side: THREE.DoubleSide });

/** A straight rod, rope or beam whose ends can move. */
export class Link {
  readonly mesh: THREE.Mesh;

  constructor(radius: number, material: THREE.Material) {
    this.mesh = prop(new THREE.CylinderGeometry(radius, radius, 1, 16), material);
  }

  set(from: THREE.Vector3, to: THREE.Vector3) {
    stretch(this.mesh, from, to);
  }
}

/** A coil spring whose ends can move. */
export class Coil {
  readonly mesh: THREE.Mesh;

  constructor(radius: number, turns: number, material: THREE.Material = metal(BRASS), wire = 0.02) {
    const steps = turns * 16;
    const points = Array.from({ length: steps + 1 }, (_, i) => v(radius * Math.cos((i / 16) * Math.PI * 2), i / steps - 0.5, radius * Math.sin((i / 16) * Math.PI * 2)));
    this.mesh = prop(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), steps * 2, wire, 8), material);
  }

  set(from: THREE.Vector3, to: THREE.Vector3) {
    stretch(this.mesh, from, to);
  }
}

const SIDES = 8;

/**
 * A line of light, water or motion through any points in the picture plane.
 * Show part of it with `upto`. Cheap enough to redraw on every frame.
 */
export class Trace {
  readonly mesh: THREE.Mesh;
  private readonly radius: number;
  private count = 0;

  constructor(radius: number, material: THREE.Material) {
    this.radius = radius;
    this.mesh = clear(prop(new THREE.BufferGeometry(), material));
    this.mesh.frustumCulled = false;
  }

  draw(points: THREE.Vector3[], upto = 1) {
    this.mesh.visible = points.length > 1 && upto > 0;
    if (!this.mesh.visible) return;
    if (points.length !== this.count) this.resize(points.length);
    const position = this.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    const normal = this.mesh.geometry.getAttribute('normal') as THREE.BufferAttribute;
    const lengths = points.slice(1).map((point, i) => point.distanceTo(points[i]!));
    let left = lengths.reduce((sum, length) => sum + length, 0) * Math.min(1, upto);
    const at = points[0]!.clone();
    points.forEach((point, i) => {
      if (i) {
        // Whatever lies past the end gathers at the end, where it can't be seen.
        const length = lengths[i - 1]!;
        if (left >= length) at.copy(point);
        else if (left > 0) at.copy(points[i - 1]!).lerp(point, left / length);
        left -= length;
      }
      const [before, after] = [points[Math.max(0, i - 1)]!, points[Math.min(points.length - 1, i + 1)]!];
      const heading = Math.atan2(after.y - before.y, after.x - before.x);
      for (let side = 0; side < SIDES; side++) {
        const turn = (side / SIDES) * Math.PI * 2;
        const [x, y, z] = [-Math.sin(heading) * Math.cos(turn), Math.cos(heading) * Math.cos(turn), Math.sin(turn)];
        normal.setXYZ(i * SIDES + side, x, y, z);
        position.setXYZ(i * SIDES + side, at.x + x * this.radius, at.y + y * this.radius, at.z + z * this.radius);
      }
    });
    position.needsUpdate = normal.needsUpdate = true;
  }

  private resize(count: number) {
    this.count = count;
    this.mesh.geometry.dispose();
    const index: number[] = [];
    for (let i = 0; i < count - 1; i++) {
      for (let side = 0; side < SIDES; side++) {
        const [a, b] = [i * SIDES + side, i * SIDES + ((side + 1) % SIDES)];
        index.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
      }
    }
    this.mesh.geometry = new THREE.BufferGeometry()
      .setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * SIDES * 3), 3))
      .setAttribute('normal', new THREE.BufferAttribute(new Float32Array(count * SIDES * 3), 3))
      .setIndex(index);
  }
}

/** Many small balls drawn at once, for charges, droplets and photons. */
export class Beads {
  readonly mesh: THREE.InstancedMesh;
  private readonly matrix = new THREE.Matrix4();

  constructor(count: number, radius: number, material: THREE.Material) {
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(radius, 18, 12), material, count);
    this.mesh.frustumCulled = false;
    for (let i = 0; i < count; i++) this.put(i);
  }

  /** Leave out the position to hide a ball. */
  put(i: number, x = 0, y = 0, z = 0, size = 0) {
    this.matrix.makeScale(size, size, size).setPosition(x, y, z);
    this.mesh.setMatrixAt(i, this.matrix);
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** A point some way along a path of straight pieces, wrapping round at the end. */
export function along(points: THREE.Vector3[], distance: number) {
  const lengths = points.slice(1).map((point, i) => point.distanceTo(points[i]!));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  let left = ((distance % total) + total) % total;
  let i = 0;
  while (i < lengths.length - 1 && left > lengths[i]!) left -= lengths[i++]!;
  return points[i]!.clone().lerp(points[i + 1]!, Math.min(1, left / lengths[i]!));
}

function stretch(mesh: THREE.Mesh, from: THREE.Vector3, to: THREE.Vector3) {
  const length = Math.max(1e-4, from.distanceTo(to));
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(UP, to.clone().sub(from).divideScalar(length));
  mesh.scale.y = length;
}

/** Joins parts into one mesh with painted vertices, because the strobe trail copies single meshes. */
export function painted(parts: [THREE.BufferGeometry, string][], roughness = 0.3) {
  const pieces = parts.map(([geometry, color]) => {
    const piece = geometry.index ? geometry.toNonIndexed() : geometry;
    const { r, g, b } = new THREE.Color(color);
    const count = piece.getAttribute('position').count;
    piece.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: count }, () => [r, g, b]).flat(), 3));
    return piece;
  });
  const material = paint('#ffffff', roughness);
  material.vertexColors = true;
  const mesh = prop(mergeGeometries(pieces), material);
  for (const piece of pieces) piece.dispose();
  return mesh;
}

const round = (w: number, h: number, d: number) => new RoundedBoxGeometry(w, h, d, 4, Math.min(w, h, d) * 0.2);

/** A lab cart. Its wheels touch y = 0 and it is centered on x = 0. */
export function cart(color: string, length = 0.9) {
  const wheel = (x: number, z: number): [THREE.BufferGeometry, string][] => [
    [new THREE.CylinderGeometry(0.1, 0.1, 0.07, 32).rotateX(Math.PI / 2).translate(x, 0.1, z), INK],
    [new THREE.CylinderGeometry(0.045, 0.045, 0.08, 24).rotateX(Math.PI / 2).translate(x, 0.1, z), BRASS],
  ];
  const w = length * 0.32;
  return painted([
    [round(length, 0.22, 0.5).translate(0, 0.25, 0), color],
    [round(length * 0.86, 0.05, 0.42).translate(0, 0.375, 0), CHALK],
    ...wheel(-w, 0.24), ...wheel(w, 0.24), ...wheel(-w, -0.24), ...wheel(w, -0.24),
  ]);
}

/** A brass lab mass with a hook. Hangs from the origin. Scale it to show how heavy it is. */
export function weight(color = BRASS) {
  return painted([
    [new THREE.TorusGeometry(0.06, 0.018, 12, 32).translate(0, -0.06, 0), INK],
    [new THREE.CylinderGeometry(0.06, 0.1, 0.08, 32).translate(0, -0.15, 0), color],
    [new THREE.CylinderGeometry(0.2, 0.2, 0.36, 48).translate(0, -0.37, 0), color],
    [new THREE.CylinderGeometry(0.206, 0.206, 0.04, 48).translate(0, -0.37, 0), INK],
  ]);
}

/** A small pennant on a pole. */
export function flag(x: number, height = 1.4, color = TOMATO, z = -0.55) {
  const cloth = new THREE.Shape().moveTo(0, 0).lineTo(0.55, -0.19).lineTo(0, -0.38).lineTo(0, 0);
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.add(
    post(0, 0, 0, height, 0.022, metal(BRASS)),
    prop(new THREE.ExtrudeGeometry(cloth, { depth: 0.02, bevelEnabled: false }), paint(color, 0.7), 0.02, height - 0.03, -0.01),
    disc(0.13, 0.05, paint(INK), 0, 0.025),
  );
  return group;
}

/** A table to build on, with the photographer's flash behind it. The top is at y = 0. */
export function table(stage: Stage, from: number, to: number, { depth = 1.9, light = to - 0.6, height = 3 } = {}) {
  const thick = 0.3;
  stage.floor = -thick;
  const lamp = flash(light, -1.9, height, light > (from + to) / 2 ? -0.95 : 0.95);
  lamp.position.y = -thick;
  stage.props.add(prop(new RoundedBoxGeometry(to - from, thick, depth, 5, 0.05), wood('#dcae72', '#9a6230'), (from + to) / 2, -thick / 2, 0), lamp);
}

/** Words on a small white plate. Change `text` at any time. An empty `plate` leaves just the words. */
export class Tag {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly pen: CanvasRenderingContext2D;
  private readonly map: THREE.CanvasTexture;
  private shown = '';
  private readonly ink: string;
  private readonly plate: string;

  constructor(height = 0.3, { wide = 3.2, ink = INK, plate = CHALK } = {}) {
    this.ink = ink;
    this.plate = plate;
    const canvas = document.createElement('canvas');
    canvas.height = 96;
    canvas.width = Math.round(96 * wide);
    this.pen = canvas.getContext('2d')!;
    this.map = new THREE.CanvasTexture(canvas);
    this.map.colorSpace = THREE.SRGBColorSpace;
    this.map.anisotropy = 8;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(height * wide, height), new THREE.MeshBasicMaterial({ map: this.map, transparent: true }));
  }

  at(x: number, y: number, z = 0) {
    this.mesh.position.set(x, y, z);
    return this;
  }

  set text(words: string) {
    if (words === this.shown) return;
    this.shown = words;
    const { pen } = this;
    const { width, height } = pen.canvas;
    pen.clearRect(0, 0, width, height);
    pen.font = `700 62px ${FONT}`;
    if (this.plate) {
      const reach = Math.min(width, pen.measureText(words).width + 56);
      pen.fillStyle = this.plate;
      pen.beginPath();
      pen.roundRect((width - reach) / 2, 0, reach, height, height / 2);
      pen.fill();
    }
    pen.fillStyle = this.ink;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillText(words, width / 2, height * 0.54, width - 24);
    this.map.needsUpdate = true;
  }
}

export const tag = (text: string, x: number, y: number, z = 0, height = 0.3, options = {}) => {
  const one = new Tag(height, options).at(x, y, z);
  one.text = text;
  return one.mesh;
};

/** A flat picture you can repaint at any time. Give it depth with `board`. */
export class Sheet {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  private readonly pen: CanvasRenderingContext2D;
  private readonly map: THREE.CanvasTexture;
  private key = '';

  constructor(width: number, height: number, pixels = 110) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * pixels);
    canvas.height = Math.round(height * pixels);
    this.pen = canvas.getContext('2d')!;
    this.map = new THREE.CanvasTexture(canvas);
    this.map.colorSpace = THREE.SRGBColorSpace;
    this.map.anisotropy = 8;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({ map: this.map, roughness: 0.8 }));
    this.mesh.receiveShadow = true;
  }

  /** Repaints only when `key` changes. Coordinates run from 0 to 1, left to right and top to bottom. */
  draw(key: string, paint: (pen: CanvasRenderingContext2D, width: number, height: number) => void) {
    if (key === this.key) return;
    this.key = key;
    const { width, height } = this.pen.canvas;
    this.pen.setTransform(1, 0, 0, 1, 0, 0);
    this.pen.globalAlpha = 1;
    paint(this.pen, width, height);
    this.map.needsUpdate = true;
  }
}

/** A round instrument with one hand. Used as a stopwatch, a meter and a metronome. */
export class Dial {
  readonly group = new THREE.Group();
  private readonly hand = new THREE.Group();
  private readonly sweep: number;
  private readonly from: number;

  /** `marks` are [fraction of a full reading, words]. `target` paints a wedge between two fractions. */
  constructor(radius: number, marks: [number, string][], { target = undefined as [number, number] | undefined, title = '', sweep = Math.PI * 2, from = Math.PI / 2 } = {}) {
    this.sweep = sweep;
    this.from = from;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const pen = canvas.getContext('2d')!;
    const angle = (part: number) => -from + part * sweep;
    pen.fillStyle = '#fffdf7';
    pen.fillRect(0, 0, 512, 512);
    pen.translate(256, 256);
    if (target) {
      pen.fillStyle = '#ffb99f';
      pen.beginPath();
      pen.moveTo(0, 0);
      pen.arc(0, 0, 236, angle(target[0]), angle(target[1]));
      pen.fill();
    }
    pen.fillStyle = INK;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.font = `700 64px ${FONT}`;
    for (const [part, words] of marks) {
      const a = angle(part);
      pen.save();
      pen.rotate(a);
      pen.fillRect(204, -5, 36, 10);
      pen.restore();
      pen.fillText(words, Math.cos(a) * 158, Math.sin(a) * 158);
    }
    pen.font = `600 44px ${FONT}`;
    if (title) pen.fillText(title, 0, 84);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const face = new THREE.Mesh(new THREE.CircleGeometry(radius, 72), new THREE.MeshStandardMaterial({ map, roughness: 0.6 }));
    face.position.z = 0.061;
    face.receiveShadow = true;
    const needle = block(radius * 0.86, radius * 0.06, 0.02, paint(TOMATO), radius * 0.33, 0, 0.09);
    this.hand.add(needle, prop(new THREE.CylinderGeometry(radius * 0.09, radius * 0.09, 0.05, 32).rotateX(Math.PI / 2), metal(BRASS), 0, 0, 0.09));
    this.group.add(
      prop(new THREE.CylinderGeometry(radius * 1.03, radius * 1.03, 0.12, 72).rotateX(Math.PI / 2), paint(INK)),
      prop(new THREE.TorusGeometry(radius * 1.02, radius * 0.06, 16, 72), metal(BRASS), 0, 0, 0.06),
      face,
      this.hand,
    );
    this.set(0);
  }

  set(part: number) {
    this.hand.rotation.z = this.from - part * this.sweep;
  }

  at(x: number, y: number, z = 0) {
    this.group.position.set(x, y, z);
    return this;
  }
}

interface Axis {
  from: number;
  to: number;
  label: string;
  /** Distance between labelled marks. */
  every?: number;
}

type Point = [number, number];

/** A graph on an easel. Draw on it as often as you like, in the graph's own units. */
export class Board {
  readonly group = new THREE.Group();
  readonly focus: { x: number; y: number; w: number; h: number };
  private readonly pen: CanvasRenderingContext2D;
  private readonly map: THREE.CanvasTexture;
  private readonly x: Axis;
  private readonly y: Axis;
  private readonly box: { left: number; right: number; top: number; bottom: number };

  constructor({ at, size, x, y, z = -0.9, legs = true }: { at: Point; size: Point; x: Axis; y: Axis; z?: number; legs?: boolean }) {
    const [w, h] = size;
    this.focus = { x: at[0], y: at[1], w, h };
    this.x = x;
    this.y = y;
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = Math.round((960 * h) / w);
    this.pen = canvas.getContext('2d')!;
    this.box = { left: 100, right: canvas.width - 40, top: 40, bottom: canvas.height - 92 };
    this.map = new THREE.CanvasTexture(canvas);
    this.map.colorSpace = THREE.SRGBColorSpace;
    this.map.anisotropy = 8;
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: this.map, roughness: 0.8 }));
    sheet.position.z = 0.046;
    sheet.receiveShadow = true;
    this.group.add(prop(new RoundedBoxGeometry(w + 0.16, h + 0.16, 0.08, 4, 0.03), wood('#8a5a34', '#4d2d16')), sheet);
    this.group.position.set(at[0], at[1], z);
    const foot = at[1] - h / 2 - 0.08;
    if (legs && foot > 0.02) {
      const steel = metal(STEEL);
      for (const side of [-0.38, 0.38]) this.group.add(post(side * w, -0.06, -at[1], -h / 2, 0.035, steel));
    }
    this.draw(() => {});
  }

  /** Framing for a close-up of the graph. */
  get frame() {
    const { x, y, w, h } = this.focus;
    return { left: x - w / 2 - 0.2, right: x + w / 2 + 0.2, bottom: y - h / 2 - 0.2, top: y + h / 2 + 0.2, center: true };
  }

  draw(paint: (plot: Plot) => void) {
    const { pen, box, x, y } = this;
    const { width, height } = pen.canvas;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.fillStyle = '#fffdf7';
    pen.fillRect(0, 0, width, height);
    const place = (px: number, py: number): Point => [
      box.left + ((px - x.from) / (x.to - x.from)) * (box.right - box.left),
      box.bottom - ((py - y.from) / (y.to - y.from)) * (box.bottom - box.top),
    ];
    pen.lineCap = pen.lineJoin = 'round';
    pen.fillStyle = INK;
    pen.font = `600 34px ${FONT}`;
    pen.strokeStyle = '#d5d6e0';
    pen.lineWidth = 2;
    const marks = ({ from, to, every }: Axis) => (every ? Array.from({ length: Math.floor((to - from) / every + 1e-6) + 1 }, (_, i) => from + i * every) : []);
    const show = (value: number) => String(Math.round(value * 100) / 100).replace('-', '−');
    pen.textAlign = 'center';
    pen.textBaseline = 'top';
    for (const mark of marks(x)) {
      const [left] = place(mark, 0);
      line(pen, [[left, box.top], [left, box.bottom]]);
      pen.fillText(show(mark), left, box.bottom + 10);
    }
    pen.textAlign = 'right';
    pen.textBaseline = 'middle';
    for (const mark of marks(y)) {
      const [, top] = place(0, mark);
      line(pen, [[box.left, top], [box.right, top]]);
      pen.fillText(show(mark), box.left - 12, top);
    }
    paint(new Plot(pen, place));
    pen.setLineDash([]);
    pen.strokeStyle = INK;
    pen.lineWidth = 5;
    const zero = Math.min(box.bottom, Math.max(box.top, place(0, 0)[1]));
    line(pen, [[box.left, box.top], [box.left, box.bottom]]);
    line(pen, [[box.left, zero], [box.right, zero]]);
    pen.fillStyle = INK;
    pen.font = `700 38px ${FONT}`;
    pen.textAlign = 'right';
    pen.textBaseline = 'bottom';
    pen.fillText(x.label, box.right, height - 4);
    pen.textAlign = 'left';
    pen.textBaseline = 'top';
    pen.fillText(y.label, box.left + 16, 4);
    this.map.needsUpdate = true;
  }
}

function line(pen: CanvasRenderingContext2D, points: Point[]) {
  pen.beginPath();
  points.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
  pen.stroke();
}

export class Plot {
  private readonly pen: CanvasRenderingContext2D;
  private readonly place: (x: number, y: number) => Point;

  constructor(pen: CanvasRenderingContext2D, place: (x: number, y: number) => Point) {
    this.pen = pen;
    this.place = place;
  }

  curve(points: Point[], color = INK, { width = 9, dash = false } = {}) {
    this.pen.strokeStyle = color;
    this.pen.lineWidth = width;
    this.pen.setLineDash(dash ? [6, 20] : []);
    line(this.pen, points.map(([x, y]) => this.place(x, y)));
    this.pen.setLineDash([]);
  }

  /** Fills between a curve and zero, or a closed outline with `closed`. */
  area(points: Point[], color: string, closed = false) {
    if (!points.length) return;
    const outline = closed ? points : [[points[0]![0], 0] as Point, ...points, [points.at(-1)![0], 0] as Point];
    this.pen.fillStyle = color;
    this.pen.beginPath();
    outline.forEach(([x, y], i) => {
      const at = this.place(x, y);
      if (i) this.pen.lineTo(...at);
      else this.pen.moveTo(...at);
    });
    this.pen.fill();
  }

  dot(x: number, y: number, color = TOMATO, radius = 17) {
    const [left, top] = this.place(x, y);
    this.pen.beginPath();
    this.pen.arc(left, top, radius, 0, Math.PI * 2);
    this.pen.fillStyle = color;
    this.pen.fill();
    this.pen.strokeStyle = CHALK;
    this.pen.lineWidth = 5;
    this.pen.stroke();
  }

  text(words: string, x: number, y: number, color = INK) {
    this.pen.fillStyle = color;
    this.pen.font = `700 36px ${FONT}`;
    this.pen.textAlign = 'center';
    this.pen.textBaseline = 'middle';
    this.pen.fillText(words, ...this.place(x, y));
  }
}

/** Points along a function, for `Plot.curve`. */
export const sample = (f: (x: number) => number, from: number, to: number, count = 80): Point[] =>
  Array.from({ length: count + 1 }, (_, i) => {
    const x = from + ((to - from) * i) / count;
    return [x, f(x)];
  });
