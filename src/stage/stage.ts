import * as THREE from 'three';
import type { Bounds } from '../levels/types.ts';
import { clamp } from '../physics/constants.ts';
import { papers, type Paper } from '../styles/papers.ts';
import { prefersReducedMotion } from '../ui/dom.ts';
import { aim, distanceFor, FOV, type View } from './lens.ts';
import { getStudio, lights, strike } from './studio.ts';

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** Where the camera stands by default, and how far it follows the pointer. */
const STAND = { side: -0.24, raise: 0.4 };
const LEAN = { side: 0.11, raise: 0.07 };

/**
 * The set for a level: a sheet of backdrop paper, lights and a camera. Levels
 * put their props in `props`, using metres, with motion in the z = 0 plane.
 */
export class Stage {
  readonly props = new THREE.Group();
  readonly canvas: HTMLCanvasElement;
  paper = new THREE.Color();

  private readonly studio = getStudio();
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(FOV, 1, 1, 900);
  private readonly backdrop: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private readonly resizer = new ResizeObserver(() => this.resize());
  private readonly still = prefersReducedMotion();

  private insets: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
  private size = { width: 1, height: 1 };
  private view: View = { x: 0, y: 0, distance: 20, atX: 0, atY: 0, ...STAND, turn: 0, yaw: 0, pitch: 0.3 };
  /** Where the player has put the camera. `view` eases toward it. */
  private want = { ...STAND, turn: 0, yaw: 0, pitch: 0.3 };
  private snap = true;
  /** Something changed since the last frame was drawn. */
  private stale = true;
  private last = 0;
  private bounds: () => Bounds = () => ({ left: -5, right: 5, bottom: 0, top: 5 });
  private update: (dt: number) => boolean = () => false;
  /** Called after each frame is drawn, to move page elements that follow the scene. */
  drawn: () => void = () => {};

  constructor() {
    this.canvas = this.studio.canvas;
    this.scene.environment = this.studio.room;
    this.scene.environmentIntensity = 0.5;
    this.backdrop = new THREE.Mesh(sheetOfPaper(), new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.75 }));
    this.backdrop.receiveShadow = true;
    this.scene.add(this.backdrop, lights({ left: -6, right: 11, bottom: -1, top: 7 }, [-7, 10, 11]), this.props);
  }

  /** Puts the canvas in the page and starts drawing. */
  open(host: HTMLElement, paper: Paper) {
    this.paper = new THREE.Color(papers[paper].color);
    // The lights add up to more than 1, so this lands back on the paper's own color.
    this.backdrop.material.color.copy(this.paper).multiplyScalar(0.8);
    // Walking around can look past the edge of the sheet, so far away everything fades into the paper.
    this.scene.background = this.paper;
    this.scene.fog = new THREE.Fog(this.paper, 150, 380);
    this.backdrop.position.y = 0;
    this.want = { ...STAND, turn: 0, yaw: 0, pitch: 0.3 };
    host.prepend(this.canvas);
    this.resizer.observe(host);
    this.snap = true;
    this.last = 0;
    this.resize();
    this.studio.renderer.setAnimationLoop((now) => this.tick(now));
  }

  /** Lowers the paper, for levels that stand on something thick. */
  set floor(height: number) {
    this.backdrop.position.y = height;
  }

  play(scene: { update(dt: number): boolean; bounds(): Bounds }) {
    this.update = (dt) => scene.update(dt);
    this.bounds = () => scene.bounds();
    this.snap = true;
    this.wake();
  }

  /** Clears the props and stops drawing. */
  close() {
    this.studio.renderer.setAnimationLoop(null);
    this.resizer.disconnect();
    this.canvas.remove();
    this.update = () => false;
    this.drawn = () => {};
    strike(this.props);
  }

  /** Space the interface covers on each side, in CSS pixels. The scene is framed inside the rest. */
  setInsets(insets: Insets) {
    this.insets = insets;
    this.wake();
  }

  /** Asks for a new frame. The stage draws only while something is moving, to save battery. */
  wake() {
    this.stale = true;
  }

  /** Shifts the camera a little with the pointer, each from -1 to 1. Measurements don't move. */
  lean(x: number, y: number) {
    if (this.still) return;
    this.want.side = STAND.side + LEAN.side * x;
    this.want.raise = STAND.raise - LEAN.raise * y;
    this.wake();
  }

  /** Steps into the scene to walk around it, or back out to measure. */
  walk(on: boolean) {
    this.want.turn = on ? 1 : 0;
    this.want.yaw = on ? -0.62 : 0;
    this.want.pitch = on ? 0.36 : 0.3;
    this.wake();
  }

  /** Walks around the scene by an amount in radians. */
  orbit(yaw: number, pitch: number) {
    this.want.yaw = clamp(this.want.yaw + yaw, -1.25, 1.25);
    this.want.pitch = clamp(this.want.pitch + pitch, 0.04, 1.2);
    this.wake();
  }

  /** The point on the z = 0 plane under a position in the window. */
  toWorld(clientX: number, clientY: number) {
    const box = this.canvas.getBoundingClientRect();
    const pointer = new THREE.Vector2(
      ((clientX - box.left) / box.width) * 2 - 1,
      1 - ((clientY - box.top) / box.height) * 2,
    );
    const ray = new THREE.Raycaster();
    ray.setFromCamera(pointer, this.camera);
    const hit = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), new THREE.Vector3());
    return { x: hit?.x ?? 0, y: hit?.y ?? 0 };
  }

  /** Where a point in the z = 0 plane shows up, in CSS pixels from the canvas corner. */
  toScreen(x: number, y: number) {
    const seen = new THREE.Vector3(x, y, 0).project(this.camera);
    return { left: ((seen.x + 1) / 2) * this.size.width, top: ((1 - seen.y) / 2) * this.size.height };
  }

  private tick(now: number) {
    const dt = this.last ? (now - this.last) / 1000 : 0;
    this.last = now;
    if (this.update(dt)) this.wake();
    if (!this.stale) return;
    this.stale = this.moveCamera(dt);
    this.studio.renderer.render(this.scene, this.camera);
    this.drawn();
  }

  /** Eases toward the framing the level and player want. Returns true until it gets there. */
  private moveCamera(dt: number) {
    const { width, height } = this.size;
    const { top, right, bottom, left } = this.insets;
    const { view, want } = this;
    const box = this.bounds();
    const freeWidth = Math.max(120, width - left - right);
    const freeHeight = Math.max(90, height - top - bottom);
    // World metres per CSS pixel, set by whichever direction is tighter.
    const scale = Math.max((box.right - box.left) / freeWidth, (box.top - box.bottom) / freeHeight);

    // Measuring stands the scene on the bottom of the free area, so spare height
    // becomes sky. Walking around turns about its middle.
    const lift = box.center ? 0.5 : want.turn / 2;
    const goal: Partial<View> = {
      ...want,
      x: (box.left + box.right) / 2,
      y: box.bottom + (box.top - box.bottom) * lift,
      distance: distanceFor(scale * height) * (1 + 0.28 * want.turn),
      atX: ((left + freeWidth / 2) / width) * 2 - 1,
      atY: ((bottom + freeHeight * lift) / height) * 2 - 1,
    };

    const ease = this.snap || this.still ? 1 : 1 - Math.exp(-dt * 6);
    this.snap = false;
    let off = 0;
    for (const key of Object.keys(goal) as (keyof View)[]) {
      const gap = goal[key]! - view[key];
      view[key] += gap * ease;
      off += Math.abs(goal[key]! - view[key]);
    }
    aim(this.camera, view);
    return off > 0.004;
  }

  private resize() {
    const width = this.canvas.parentElement?.clientWidth || 1;
    const height = this.canvas.parentElement?.clientHeight || 1;
    this.size = { width, height };
    this.studio.renderer.setSize(width, height);
    this.camera.aspect = width / height;
    this.snap = true;
    this.wake();
  }
}

let shared: Stage | undefined;
export const getStage = () => (shared ??= new Stage());

/** Floor that curves up into a wall, so there is no horizon line. */
function sheetOfPaper() {
  const front = 160;
  const back = -2.4;
  const bend = 2.6;
  const profile: [z: number, y: number][] = [[front, 0]];
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * (Math.PI / 2);
    profile.push([back - bend * Math.sin(a), bend * (1 - Math.cos(a))]);
  }
  profile.push([back - bend, 120]);

  const positions = profile.flatMap(([z, y]) => [-400, y, z, 400, y, z]);
  const index: number[] = [];
  for (let i = 0; i < profile.length - 1; i++) {
    const a = i * 2;
    index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}
