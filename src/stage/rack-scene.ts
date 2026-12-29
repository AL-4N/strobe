import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { papers, type Paper } from '../styles/papers.ts';
import { prefersReducedMotion } from '../ui/dom.ts';
import { aim, distanceFor, type View } from './lens.ts';
import { metal, prop, STEEL, sweep, type Frame } from './props.ts';
import { getStudio, lights, strike } from './studio.ts';
import { toys, type Toy, type ToyName } from './toys.ts';

export interface StripSpec {
  /** The strip's list item. Its `.roll` and `.paper` children say where to build. */
  element: HTMLElement;
  paper: Paper;
  toy: ToyName;
}

interface Strip extends StripSpec {
  root: THREE.Group;
  sheet: THREE.Mesh;
  /** The curl at the bottom of the sheet and the toy standing on it. */
  foot: THREE.Group;
  roll: THREE.Group;
  model: Toy;
  length: number;
  pulled: number;
  delay: number;
  /** Seconds of play so far, how lively the toy is now, and how lively it should be. */
  t: number;
  life: number;
  awakeUntil: number;
  held: boolean;
}

/** World units per CSS pixel. */
const PX = 1 / 100;
const WALL = -1.05;
const BEND = 0.34;
const FLOOR = 1.14;
/** A longer lens than the levels use, so sheets near the edges don't splay out of view. */
const FOV = 15;
const STAND = { side: -0.1, raise: 0.42 };

/**
 * The unit map as a set. The page lays out real links and headings, and this
 * builds a roll of paper behind each one. The text sits on the z = 0 plane, which
 * the lens keeps exactly to scale, so the two stay lined up at any window size
 * and while the camera leans.
 */
export function openRack(host: HTMLElement, specs: StripSpec[], { unroll }: { unroll: boolean }) {
  const { canvas, renderer, room } = getStudio();
  const calm = prefersReducedMotion();
  const scene = new THREE.Scene();
  scene.environment = room;
  scene.environmentIntensity = 0.5;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 200);
  const view: View = { x: 0, y: 0, distance: 1, atX: 0, atY: 0, ...STAND, turn: 0, yaw: 0, pitch: 0 };
  const want = { ...STAND };

  const wall = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: '#cfd3de', roughness: 1 }));
  wall.position.z = WALL;
  wall.receiveShadow = true;
  const steel = metal(STEEL, 0.3);
  const pole = prop(new THREE.CylinderGeometry(0.045, 0.045, 200, 24).rotateZ(Math.PI / 2), steel);
  const brackets = new THREE.Group();
  const props = new THREE.Group();
  props.add(wall, pole, brackets);
  scene.add(props);

  const strips: Strip[] = specs.map((spec, i) => ({
    ...spec,
    root: new THREE.Group(),
    sheet: new THREE.Mesh(),
    foot: new THREE.Group(),
    roll: new THREE.Group(),
    model: toys[spec.toy](),
    length: 0,
    pulled: unroll && !calm ? 0 : 1,
    delay: 0.12 + i * 0.07,
    t: 0.4 * i,
    life: 0,
    awakeUntil: 0,
    held: false,
  }));

  let lamps: THREE.Group | undefined;
  let size = { width: 0, height: 0 };
  let clock = 0;
  let last = 0;
  let stale = true;

  /** Reads the page and builds to match. Only rebuilds paper when its width changes. */
  function lay() {
    const box = host.getBoundingClientRect();
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (width !== size.width || height !== size.height) {
      size = { width, height };
      renderer.setSize(width, height);
      camera.aspect = width / height;
      Object.assign(view, { x: (width / 2) * PX, y: (-height / 2) * PX, distance: distanceFor(height * PX, FOV) });
      if (lamps) {
        lamps.traverse((light) => light instanceof THREE.DirectionalLight && light.dispose());
        scene.remove(lamps);
      }
      lamps = lights({ left: 0, right: width * PX, bottom: -height * PX, top: 0 }, [-5, 8, 9.5]);
      scene.add(lamps);
    }

    let edge: number | undefined;
    brackets.clear();
    for (const strip of strips) {
      const roll = strip.element.querySelector('.roll')!.getBoundingClientRect();
      const item = strip.element.getBoundingClientRect();
      const paper = strip.element.querySelector<HTMLElement>('.paper')!;
      const wide = item.width * PX;
      const y = -(roll.top + roll.height / 2 - box.top) * PX;
      if (strip.root.userData.wide !== wide) build(strip, wide, (roll.height / 2) * PX);
      strip.root.position.set((item.left + item.width / 2 - box.left) * PX, y, 0);
      strip.length = (roll.height / 2 + paper.offsetHeight) * PX;
      // Shrink the toy on short sheets so it stays clear of the text above it.
      const text = paper.querySelector<HTMLElement>('ul')!;
      const space = (paper.offsetHeight - text.offsetTop - text.offsetHeight) * PX;
      strip.model.group.scale.setScalar(Math.min(1.12, (wide * 0.8) / 1.16, (space + 0.14) / 0.98));

      pole.position.set(0, y, (roll.height / 2) * PX);
      const left = strip.root.position.x - wide / 2;
      if (edge !== undefined) brackets.add(bracket((edge + left) / 2, y, pole.position.z));
      edge = left + wide;
    }
    stale = true;
  }

  function bracket(x: number, y: number, z: number) {
    const arm = prop(new RoundedBoxGeometry(0.035, 0.1, z - WALL, 2, 0.012), steel, x, y, (z + WALL) / 2);
    const plate = prop(new RoundedBoxGeometry(0.09, 0.42, 0.04, 3, 0.015), steel, x, y - 0.16, WALL + 0.02);
    return new THREE.Group().add(arm, plate);
  }

  function build(strip: Strip, wide: number, radius: number) {
    strip.foot.remove(strip.model.group);
    strike(strip.root);
    strip.root.userData.wide = wide;
    const color = new THREE.Color(papers[strip.paper].color).multiplyScalar(0.8);
    const paper = new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide, envMapIntensity: 0.8 });

    // What is still wound up: paper around a cardboard core.
    const ends = new THREE.MeshStandardMaterial({ map: windings(), color, roughness: 1 });
    strip.roll = new THREE.Group();
    strip.roll.position.z = radius;
    const wound = prop(new THREE.CylinderGeometry(radius, radius, wide + 0.03, 72).rotateZ(Math.PI / 2), paper);
    wound.material = [paper, ends, ends] as unknown as THREE.Material;
    const core = prop(new THREE.CylinderGeometry(0.085, 0.085, wide + 0.12, 32).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#b98d5e', roughness: 0.9 }));
    strip.roll.userData.radius = radius;
    strip.roll.add(wound, core);

    // The hanging sheet is one unit long and gets stretched as it is pulled down.
    strip.sheet = prop(new THREE.BoxGeometry(wide, 1, 0.014).translate(0, -0.5, -0.007), paper);

    // At the bottom it sweeps forward into a little stage, then droops at the lip.
    const path: Frame[] = [];
    for (let i = 0; i <= 18; i++) {
      const a = -Math.PI / 2 + (i / 18) * (Math.PI / 2);
      path.push({ x: BEND * (1 + Math.sin(a)), y: BEND * (1 - Math.cos(a)), z: 0, heading: a });
    }
    for (let i = 1; i <= 10; i++) {
      const a = -(i / 10) * 0.75;
      path.push({ x: FLOOR - 0.15 + 0.2 * Math.sin(-a), y: -0.2 * (1 - Math.cos(a)), z: 0, heading: a });
    }
    const half = wide / 2;
    const curl = sweep(path, [[-half, -0.014], [half, -0.014], [half, 0], [-half, 0]], paper);
    curl.rotation.y = -Math.PI / 2;

    strip.foot = new THREE.Group();
    strip.model.group.position.set(0, 0, 0.64);
    strip.foot.add(curl, strip.model.group);
    strip.root.add(strip.roll, strip.sheet, strip.foot);
    props.add(strip.root);
  }

  function frame(now: number) {
    const dt = Math.min(0.1, last ? (now - last) / 1000 : 0);
    last = now;
    clock += dt;
    let moving = stale;
    stale = false;

    const ease = 1 - Math.exp(-dt * 5);
    const drift = Math.abs(want.side - view.side) + Math.abs(want.raise - view.raise);
    view.side += (want.side - view.side) * ease;
    view.raise += (want.raise - view.raise) * ease;
    moving ||= drift > 0.0005;

    for (const strip of strips) {
      if (strip.pulled < 1 && clock > strip.delay) {
        strip.pulled = Math.min(1, strip.pulled + dt / 0.95);
        if (strip.pulled === 1) strip.awakeUntil = clock + 3;
        moving = true;
      }
      const target = !calm && (strip.held || clock < strip.awakeUntil) ? 1 : 0;
      strip.life += (target - strip.life) * (1 - Math.exp(-dt * 3.2));
      if (strip.life < 0.004) strip.life = 0;
      if (strip.life > 0) {
        strip.t += dt * strip.life;
        moving = true;
      }
      if (moving) pose(strip);
    }
    if (!moving) return;
    aim(camera, view);
    renderer.render(scene, camera);
  }

  function pose(strip: Strip) {
    // Overshoots slightly and settles, like paper with some weight to it.
    const p = strip.pulled;
    const out = p === 1 ? 1 : 1 - Math.exp(-6.5 * p) * Math.cos(5.2 * p) * (1 - p);
    const length = Math.max(BEND + 0.05, strip.length * out);
    strip.sheet.scale.y = length - BEND;
    strip.foot.position.y = -length;
    const thick = 1.32 - 0.32 * p;
    strip.roll.scale.set(1, thick, thick);
    strip.roll.position.z = strip.roll.userData.radius * thick;
    strip.model.play(strip.t, strip.life);
  }

  const listeners = new AbortController();
  const { signal } = listeners;
  for (const strip of strips) {
    const hold = (held: boolean) => () => {
      strip.held = held;
      stale = true;
    };
    strip.element.addEventListener('pointerenter', hold(true), { signal });
    strip.element.addEventListener('pointerleave', hold(false), { signal });
    strip.element.addEventListener('focusin', hold(true), { signal });
    strip.element.addEventListener('focusout', hold(false), { signal });
    if (!unroll && !calm) strip.awakeUntil = 3;
  }
  if (!calm) {
    host.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse') return;
      want.side = STAND.side + 0.13 * ((event.clientX / innerWidth) * 2 - 1);
      want.raise = STAND.raise - 0.05 * ((event.clientY / innerHeight) * 2 - 1);
    }, { signal });
  }
  host.querySelector('.rail')!.addEventListener('scroll', lay, { signal, passive: true });
  const watcher = new ResizeObserver(lay);
  watcher.observe(host);

  lay();
  host.prepend(canvas);
  renderer.setAnimationLoop(frame);

  return () => {
    listeners.abort();
    watcher.disconnect();
    renderer.setAnimationLoop(null);
    canvas.remove();
    strike(props);
    lamps?.traverse((light) => light instanceof THREE.DirectionalLight && light.dispose());
  };
}

/** The end of a roll: thin rings where the layers of paper show. */
function windings() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = '#ffffff';
  pen.fillRect(0, 0, 256, 256);
  pen.strokeStyle = '#6b6480';
  for (let r = 48; r < 128; r += 5) {
    pen.globalAlpha = 0.25 + 0.2 * Math.sin(r * 1.7);
    pen.beginPath();
    pen.arc(128, 128, r, 0, Math.PI * 2);
    pen.stroke();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}
