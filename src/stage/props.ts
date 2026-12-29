import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const INK = '#1d1a3d';
export const CHALK = '#ffffff';

/** Glossy enamel by default. Raise `roughness` for wood, felt or card. */
export const paint = (color: THREE.ColorRepresentation, roughness = 0.32) =>
  new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat: roughness < 0.5 ? 0.6 : 0, clearcoatRoughness: 0.25 });

/** Polished metal. Reads as brass, steel or copper depending on the color. */
export const metal = (color: THREE.ColorRepresentation, roughness = 0.24) =>
  new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, envMapIntensity: 1.7 });

export const BRASS = '#d9a441';
export const STEEL = '#aeb4c4';

const planks = new Map<string, HTMLCanvasElement>();

/** Planed timber with grain along the texture's length. */
export function wood(base = '#e2b77c', grain = '#a8713a', repeat = 1) {
  const map = new THREE.CanvasTexture(planks.get(base) ?? plank(base, grain));
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat, 1);
  map.anisotropy = 8;
  return new THREE.MeshPhysicalMaterial({ map, roughness: 0.68, clearcoat: 0.12, clearcoatRoughness: 0.5 });
}

function plank(base: string, grain: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = base;
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.strokeStyle = grain;
  // A fixed pattern rather than Math.random(), so the timber looks the same every visit.
  for (let i = 0; i < 90; i++) {
    const wobble = (n: number) => Math.sin(i * 12.9898 + n * 78.233) * 0.5 + Math.sin(i * 4.1 + n * 1.7) * 0.5;
    const y = ((i * 0.618034) % 1) * canvas.height;
    pen.globalAlpha = 0.05 + 0.13 * Math.abs(wobble(1));
    pen.lineWidth = 0.6 + 2.6 * Math.abs(wobble(2));
    pen.beginPath();
    pen.moveTo(0, y);
    for (let x = 0; x <= canvas.width; x += 64) pen.lineTo(x, y + wobble(3 + x / 420) * 7);
    pen.stroke();
  }
  planks.set(base, canvas);
  return canvas;
}

export function prop(geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** A shape turned on a lathe, from [radius, height] pairs. */
export const turned = (profile: [number, number][], material: THREE.Material) =>
  prop(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 72), material);

/** A round post from one height to another. */
export const post = (x: number, z: number, from: number, to: number, radius: number, material: THREE.Material) =>
  prop(new THREE.CylinderGeometry(radius, radius, to - from, 24), material, x, (from + to) / 2, z);

/**
 * A long timber bench with a scale set into its top, like the tracks in a physics
 * lab. Marks run front to back, so anything standing on the bench can be read off
 * directly whatever the camera is doing. The top is at y = 0, zero is at x = 0.
 */
export function bench(metres: number, from: number, to: number, thickness = 0.34) {
  const group = new THREE.Group();
  const slab = prop(new RoundedBoxGeometry(to - from, thickness, 1.9, 5, 0.05), wood('#dcae72', '#9a6230', 1), (from + to) / 2, -thickness / 2, 0);
  group.add(slab);

  const px = 190;
  const margin = 0.3;
  const depth = 1.1;
  const canvas = document.createElement('canvas');
  canvas.width = (metres + margin * 2) * px;
  canvas.height = depth * px;
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = '#fffdf7';
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.fillStyle = INK;
  pen.textAlign = 'center';
  pen.textBaseline = 'alphabetic';
  for (let i = 0; i <= Math.round(metres * 10); i++) {
    const x = (margin + i / 10) * px;
    const reach = i % 10 === 0 ? 0.42 : i % 5 === 0 ? 0.24 : 0.13;
    pen.fillRect(x - 2, 0, i % 10 ? 3 : 5, canvas.height * reach);
    if (i % 10) continue;
    // Stretched like lettering on a road, so it reads right from a low angle.
    pen.save();
    pen.translate(x, canvas.height * 0.93);
    pen.scale(1, 2.1);
    pen.font = `700 ${canvas.height * 0.27}px "Gabarito Variable", sans-serif`;
    pen.fillText(i === Math.round(metres * 10) ? `${i / 10} m` : `${i / 10}`, 0, 0);
    pen.restore();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;
  const scale = new THREE.Mesh(
    new THREE.PlaneGeometry(metres + margin * 2, depth).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map, roughness: 0.75 }),
  );
  scale.position.set(metres / 2, 0.004, 0.33);
  scale.receiveShadow = true;
  group.add(scale);
  return group;
}

/** The photographer's flash: a dish on a tripod. Set dressing, and where the name comes from. */
export function flash(x: number, z: number, height: number, turn: number) {
  const group = new THREE.Group();
  const black = paint('#23204a', 0.45);
  group.position.set(x, 0, z);
  for (let i = 0; i < 3; i++) {
    const leg = prop(new THREE.CylinderGeometry(0.022, 0.022, 1.15, 12), black);
    const a = (i / 3) * Math.PI * 2 + 0.4;
    leg.position.set(Math.cos(a) * 0.33, 0.45, Math.sin(a) * 0.33);
    leg.rotation.set(-Math.sin(a) * 0.62, 0, Math.cos(a) * 0.62, 'YXZ');
    group.add(leg);
  }
  group.add(post(0, 0, 0.35, height, 0.035, metal(STEEL)));
  const head = new THREE.Group();
  head.position.y = height;
  head.rotation.set(0.12, turn, 0, 'YXZ');
  const forward = new THREE.Group();
  forward.rotation.x = Math.PI / 2;
  const bowl: [number, number][] = Array.from({ length: 15 }, (_, i) => {
    const r = 0.14 + (i / 14) * 0.5;
    return [r, 0.1 + 0.42 * ((r - 0.14) / 0.5) ** 1.7];
  });
  const outside = turned(bowl, black);
  (outside.material as THREE.Material).side = THREE.DoubleSide;
  const lining = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0, 0.112), ...bowl.map(([r, y]) => new THREE.Vector2(r * 0.985, y + 0.012))], 72), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff3dc', emissiveIntensity: 0.55, side: THREE.DoubleSide }));
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 32, 24), new THREE.MeshBasicMaterial({ color: '#fffdf5' }));
  bulb.position.y = 0.24;
  forward.add(
    outside,
    lining,
    bulb,
    prop(new THREE.TorusGeometry(0.64, 0.018, 12, 72).rotateX(Math.PI / 2), metal(BRASS), 0, 0.52, 0),
    prop(new THREE.CylinderGeometry(0.17, 0.17, 0.5, 40), black, 0, -0.2, 0),
    prop(new THREE.CylinderGeometry(0.19, 0.19, 0.06, 40), metal(BRASS), 0, 0.03, 0),
  );
  head.add(forward);
  group.add(head);
  return group;
}

/** An upright wooden ruler marked in metres. Its zero is at the origin. */
export function ruler(metres: number, width = 0.36) {
  const px = 220;
  const margin = 0.18;
  const canvas = document.createElement('canvas');
  canvas.width = width * px;
  canvas.height = (metres + margin * 2) * px;
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = '#fffaf0';
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.fillStyle = INK;
  pen.font = `700 ${canvas.width * 0.46}px "Gabarito Variable", sans-serif`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  for (let i = 0; i <= Math.round(metres * 10); i++) {
    const y = canvas.height - (margin + i / 10) * px;
    const reach = i % 10 === 0 ? 0.34 : i % 5 === 0 ? 0.25 : 0.14;
    pen.fillRect(0, y - 2, canvas.width * reach, 4);
    if (i % 10 === 0) pen.fillText(`${i / 10}`, canvas.width * 0.68, y);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const face = new THREE.MeshStandardMaterial({ map, roughness: 0.7 });
  const side = new THREE.MeshStandardMaterial({ color: '#e9dcc3', roughness: 0.8 });
  const board = prop(new THREE.BoxGeometry(width, metres + margin * 2, 0.09), face, 0, metres / 2);
  board.material = [side, side, side, side, face, side] as unknown as THREE.Material;
  return new THREE.Group().add(board);
}

export interface Frame {
  /** Center line. */
  x: number;
  y: number;
  z: number;
  /** Direction of travel in the x-y plane, in radians. */
  heading: number;
}

/**
 * Pulls a cross-section along a path, like piping icing. The profile is a closed
 * outline of [z, up] pairs, counterclockwise. Hard edges stay hard.
 */
export function sweep(path: Frame[], profile: [number, number][], material: THREE.Material) {
  const positions: number[] = [];
  const normals: number[] = [];
  const index: number[] = [];

  profile.forEach(([z0, up0], edge) => {
    const [z1, up1] = profile[(edge + 1) % profile.length]!;
    const length = Math.hypot(z1 - z0, up1 - up0);
    const outZ = (up1 - up0) / length;
    const outUp = -(z1 - z0) / length;
    const base = positions.length / 3;
    path.forEach(({ x, y, z, heading }, i) => {
      const upX = -Math.sin(heading);
      const upY = Math.cos(heading);
      positions.push(x + upX * up0, y + upY * up0, z + z0, x + upX * up1, y + upY * up1, z + z1);
      normals.push(upX * outUp, upY * outUp, outZ, upX * outUp, upY * outUp, outZ);
      if (i === 0) return;
      const a = base + (i - 1) * 2;
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    });
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(index);
  return prop(geometry, material);
}
