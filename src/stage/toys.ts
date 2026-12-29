import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BRASS, CHALK, INK, metal, paint, post, prop, STEEL, sweep, turned, wood } from './props.ts';

/**
 * A desk toy for each unit, standing on its sheet of paper on the unit map.
 * Each fits a footprint about 1.1 wide and 0.9 tall, with the floor at y = 0.
 */
export interface Toy {
  group: THREE.Group;
  /**
   * Poses the toy. `t` is seconds of play so far and only runs while the toy is
   * awake. `life` fades between 0 and 1, so swings die down instead of freezing.
   */
  play(t: number, life: number): void;
}

const TOMATO = '#f0654a';
const COBALT = '#3c5fd8';
const COPPER = '#c9744a';
const { PI, sin, cos, abs } = Math;

const ball = (radius: number, material: THREE.Material, x = 0, y = 0, z = 0) =>
  prop(new THREE.SphereGeometry(radius, 40, 28), material, x, y, z);
const block = (w: number, h: number, d: number, material: THREE.Material, x = 0, y = 0, z = 0) =>
  prop(new RoundedBoxGeometry(w, h, d, 4, Math.min(w, h, d) * 0.18), material, x, y, z);
const tube = (points: THREE.Vector3[], radius: number, material: THREE.Material, closed = false) =>
  prop(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed), 140, radius, 14, closed), material);
const rod = (from: THREE.Vector3, to: THREE.Vector3, radius: number, material: THREE.Material) => {
  const mesh = prop(new THREE.CylinderGeometry(radius, radius, from.distanceTo(to), 16), material);
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  return mesh;
};
const v = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);
const glass = (color = '#ffffff', opacity = 0.24) =>
  new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity, roughness: 0.04, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
const clear = (mesh: THREE.Mesh) => {
  mesh.castShadow = false;
  return mesh;
};
const toy = (parts: THREE.Object3D[], play: Toy['play']): Toy => ({ group: new THREE.Group().add(...parts), play });

export const toys = {
  /** Kinematics: a bounce frozen by the strobe, each copy on its own pin. */
  arc() {
    const pin = metal(STEEL);
    const white = paint(CHALK, 0.2);
    const count = 7;
    const place = (i: number) => {
      const u = (i / (count - 1)) * 2 - 1;
      return { x: u * 0.48, y: 0.14 + 0.6 * (1 - u * u) };
    };
    const balls = Array.from({ length: count }, (_, i) => ball(0.082, white, place(i).x, place(i).y));
    const pins = balls.map((one) => post(one.position.x, 0, 0, one.position.y, 0.009, pin));
    return toy([block(1.12, 0.05, 0.3, wood(), 0, 0.025), ...pins, ...balls], (t, life) => {
      balls.forEach((one, i) => {
        const beat = (t * 1.1 - i * 0.11) % 1.5;
        one.scale.setScalar(1 + 0.4 * life * (beat > 0 ? Math.exp(-((beat - 0.12) ** 2) * 130) : 0));
      });
    });
  },

  /** Forces: a crate working its way up and down a slope. */
  ramp() {
    const slope = 0.52;
    const wedge = new THREE.Shape().moveTo(-0.5, 0).lineTo(0.5, 0).lineTo(0.5, Math.tan(slope)).lineTo(-0.5, 0);
    const body = prop(new THREE.ExtrudeGeometry(wedge, { depth: 0.4, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 }), paint(CHALK, 0.35), 0, 0.012, -0.2);
    const crate = block(0.27, 0.27, 0.27, paint(TOMATO));
    crate.rotation.z = slope;
    return toy([body, crate], (t, life) => {
      const along = 0.58 + 0.24 * sin(t * 1.9) * life;
      crate.position.set(-0.5 + along * cos(slope) - 0.15 * sin(slope), along * sin(slope) + 0.158 * cos(slope), 0);
    });
  },

  /** Energy: a marble that never stops looping. */
  loop() {
    const r = 0.33;
    const rail = paint(CHALK, 0.25);
    const path = Array.from({ length: 90 }, (_, i) => {
      const a = (i / 89) * PI * 2;
      return { x: r * sin(a), y: r - r * cos(a) + 0.12, z: 0.1 - 0.2 * (i / 89), heading: a };
    });
    const lead = [{ x: -0.55, y: 0.12, z: 0.1, heading: 0 }, ...path, { x: 0.55, y: 0.12, z: -0.1, heading: 0 }];
    const track = sweep(lead, [[-0.085, -0.02], [0.085, -0.02], [0.085, 0.02], [-0.085, 0.02]], rail);
    rail.side = THREE.DoubleSide;
    const marble = ball(0.075, paint(TOMATO, 0.15));
    const ink = paint(INK);
    return toy([track, marble, post(-0.45, 0.1, 0, 0.1, 0.02, ink), post(0.45, -0.1, 0, 0.1, 0.02, ink)], (t) => {
      // Faster at the bottom, slower at the top, like the real thing.
      const a = t * 4.2 + 0.62 * sin(t * 4.2) + 0.9;
      const turn = (((a / (PI * 2)) % 1) + 1) % 1;
      marble.position.set((r - 0.095) * sin(a), r - (r - 0.095) * cos(a) + 0.12, 0.1 - 0.2 * turn);
    });
  },

  /** Momentum: a cradle. */
  cradle() {
    const frame = metal(BRASS);
    const steel = metal(STEEL, 0.12);
    const [top, drop, r] = [0.82, 0.56, 0.088];
    const swings = Array.from({ length: 5 }, (_, i) => {
      const swing = new THREE.Group();
      swing.position.set((i - 2) * r * 2, top, 0);
      swing.add(ball(r, steel, 0, -drop), rod(v(0, 0, 0.19), v(0, -drop + r, 0), 0.006, frame), rod(v(0, 0, -0.19), v(0, -drop + r, 0), 0.006, frame));
      return swing;
    });
    const bars = [0.19, -0.19].map((z) => tube([v(-0.52, 0.04, z), v(-0.52, 0.45, z), v(-0.5, top - 0.03, z), v(-0.42, top, z), v(0, top, z), v(0.42, top, z), v(0.5, top - 0.03, z), v(0.52, 0.45, z), v(0.52, 0.04, z)], 0.016, frame));
    return toy([block(1.16, 0.07, 0.52, wood('#8a5a34', '#4d2d16'), 0, 0.035), ...bars, ...swings], (t, life) => {
      const beat = sin(t * 4.6) * 0.62 * life;
      swings[0]!.rotation.z = Math.min(0, -beat);
      swings[4]!.rotation.z = Math.max(0, -beat);
    });
  },

  /** Torque: a heavy ball close in balances a light one far out. */
  balance() {
    const beam = new THREE.Group();
    beam.position.y = 0.44;
    beam.add(block(1.1, 0.055, 0.2, wood()), ball(0.165, paint(INK, 0.2), -0.24, 0.19), ball(0.1, paint(CHALK, 0.2), 0.45, 0.125));
    const stand = turned([[0, 0.44], [0.02, 0.41], [0.23, 0.04], [0.24, 0], [0, 0]], metal(BRASS));
    return toy([stand, beam], (t, life) => void (beam.rotation.z = 0.13 * sin(t * 2.6) * life));
  },

  /** Rotation: a spinning top. */
  top() {
    const body = new THREE.Group();
    body.add(
      turned([[0, 0], [0.025, 0.02], [0.05, 0.1], [0.33, 0.3], [0.36, 0.35], [0.33, 0.39], [0.08, 0.44], [0.035, 0.48], [0.03, 0.7], [0.045, 0.72], [0.04, 0.75], [0, 0.75]], paint(CHALK, 0.2)),
      turned([[0.345, 0.32], [0.372, 0.35], [0.345, 0.383]], metal(BRASS)),
    );
    for (let i = 0; i < 6; i++) {
      const dot = ball(0.045, paint(TOMATO), 0.2 * cos((i * PI) / 3), 0.415, 0.2 * sin((i * PI) / 3));
      dot.scale.y = 0.3;
      body.add(dot);
    }
    const lean = new THREE.Group().add(body);
    const swing = new THREE.Group().add(lean);
    return toy([swing], (t, life) => {
      body.rotation.y = t * 11;
      swing.rotation.y = t * 1.5;
      lean.rotation.z = 0.2 - 0.09 * life;
    });
  },

  /** Oscillations: a weight on a spring. */
  spring() {
    const steel = metal(STEEL);
    const coil = tube(Array.from({ length: 120 }, (_, i) => v(0.095 * cos(i * 0.42), -i / 119, 0.095 * sin(i * 0.42))), 0.013, metal(BRASS));
    coil.position.y = 0.86;
    const bob = ball(0.15, paint(TOMATO, 0.2));
    const arm = tube([v(-0.34, 0.04), v(-0.34, 0.6), v(-0.32, 0.86), v(-0.24, 0.92), v(-0.08, 0.92), v(0, 0.91), v(0, 0.86)], 0.022, steel);
    return toy([arm, turned([[0, 0.05], [0.4, 0.05], [0.42, 0.03], [0.42, 0], [0, 0]], paint(CHALK)), coil, bob], (t, life) => {
      const stretch = 0.42 + 0.13 * sin(t * 5) * life;
      coil.scale.y = stretch;
      bob.position.y = 0.86 - stretch - 0.13;
    });
  },

  /** Fluids: a boat riding at its waterline. */
  boat() {
    const water = clear(prop(new RoundedBoxGeometry(1.02, 0.34, 0.6, 4, 0.03), glass('#7fe0ea', 0.62), 0, 0.2));
    const tank = clear(prop(new RoundedBoxGeometry(1.1, 0.52, 0.68, 4, 0.03), glass(), 0, 0.27));
    const hull = new THREE.Shape().moveTo(-0.3, 0.1).lineTo(0.32, 0.1).quadraticCurveTo(0.24, -0.08, 0.1, -0.09).lineTo(-0.18, -0.09).quadraticCurveTo(-0.28, -0.07, -0.3, 0.1);
    const sail = new THREE.Shape().moveTo(0, 0).lineTo(0.27, 0).quadraticCurveTo(0.14, 0.2, 0, 0.42);
    const boat = new THREE.Group();
    boat.add(
      prop(new THREE.ExtrudeGeometry(hull, { depth: 0.18, bevelSize: 0.02, bevelThickness: 0.03, bevelSegments: 4 }), paint(TOMATO), 0, 0, -0.09),
      post(-0.03, 0, 0.05, 0.58, 0.014, metal(BRASS)),
      prop(new THREE.ExtrudeGeometry(sail, { depth: 0.012, bevelEnabled: false }), paint(CHALK, 0.6), -0.01, 0.13, 0),
    );
    return toy([boat, water, tank], (t, life) => {
      boat.position.y = 0.36 + 0.028 * sin(t * 2.7) * life;
      boat.rotation.z = 0.07 * sin(t * 1.9 + 0.6) * life;
    });
  },

  /** Heat: gas pushing a piston. */
  piston() {
    const head = new THREE.Group().add(prop(new THREE.CylinderGeometry(0.285, 0.285, 0.08, 56), metal(BRASS)), post(0, 0, 0, 0.36, 0.03, metal(STEEL)), ball(0.07, paint(INK), 0, 0.4));
    const gas = Array.from({ length: 14 }, (_, i) => ball(0.036, paint(CHALK), 0.19 * cos(i * 2.4), 0, 0.19 * sin(i * 2.4)));
    const wall = clear(prop(new THREE.CylinderGeometry(0.31, 0.31, 0.68, 64, 1, true), glass('#ffffff', 0.3), 0, 0.38));
    return toy([turned([[0, 0.07], [0.38, 0.07], [0.41, 0.04], [0.41, 0], [0, 0]], paint(INK)), head, ...gas, wall], (t, life) => {
      const height = 0.46 + 0.12 * sin(t * 2.2) * life;
      head.position.y = height;
      gas.forEach((one, i) => (one.position.y = 0.13 + (height - 0.22) * (0.5 + 0.5 * sin(i * 1.7 + t * (3 + (i % 4))))));
    });
  },

  /** Electric charge: two charges and the field between them. */
  charges() {
    const line = metal(BRASS);
    const arcs = [-0.34, -0.17, 0, 0.17, 0.34].map((h) => tube([v(-0.36, 0.45), v(-0.2, 0.45 + h * 0.8), v(0, 0.45 + h), v(0.2, 0.45 + h * 0.8), v(0.36, 0.45)], 0.011, line));
    const beads = arcs.map(() => ball(0.034, paint(CHALK)));
    const curves = arcs.map((arc) => (arc.geometry as THREE.TubeGeometry).parameters.path);
    const steel = metal(STEEL);
    return toy(
      [ball(0.17, paint(TOMATO, 0.16), -0.36, 0.45), ball(0.17, paint(CHALK, 0.16), 0.36, 0.45), post(-0.36, 0, 0, 0.32, 0.02, steel), post(0.36, 0, 0, 0.32, 0.02, steel), block(1.05, 0.05, 0.36, wood('#8a5a34', '#4d2d16'), 0, 0.025), ...arcs, ...beads],
      (t) => beads.forEach((bead, i) => bead.position.copy(curves[i]!.getPoint(0.18 + 0.64 * ((t * 0.45 + i * 0.23) % 1)))),
    );
  },

  /** Circuits: a lamp. */
  bulb() {
    const filament = new THREE.MeshStandardMaterial({ color: '#ffb454', emissive: '#ff9a2e', emissiveIntensity: 1 });
    const wire = tube(Array.from({ length: 60 }, (_, i) => v(-0.11 + i * 0.0037, 0.56 + 0.03 * sin(i * 0.95), 0.03 * cos(i * 0.95))), 0.008, filament);
    const envelope = clear(turned([[0.12, 0.24], [0.13, 0.32], [0.24, 0.46], [0.275, 0.6], [0.24, 0.75], [0.13, 0.85], [0, 0.88]], glass('#fff4d8', 0.34)));
    const brass = metal(BRASS);
    return toy(
      [turned([[0, 0.06], [0.36, 0.06], [0.39, 0.03], [0.39, 0], [0, 0]], paint(INK)), turned([[0, 0.27], [0.14, 0.26], [0.13, 0.22], [0.145, 0.19], [0.13, 0.16], [0.145, 0.13], [0.13, 0.1], [0.16, 0.05]], brass), rod(v(-0.05, 0.26), v(-0.11, 0.56), 0.007, brass), rod(v(0.05, 0.26), v(0.11, 0.56), 0.007, brass), wire, envelope],
      // Brightens and dims slowly. Never make it blink.
      (t, life) => void (filament.emissiveIntensity = 1 + life * (1.6 + 1.2 * sin(t * 1.6))),
    );
  },

  /** Magnetism: a horseshoe magnet picking up a ball bearing. */
  magnet() {
    const arm = (from: number, to: number, color: string) => {
      const points = Array.from({ length: 24 }, (_, i) => {
        const u = from + ((to - from) * i) / 23;
        if (u < 0.3) return v(-0.24, 0.32 + u);
        if (u > 0.7) return v(0.24, 0.32 + 1 - u);
        const a = PI - ((u - 0.3) / 0.4) * PI;
        return v(0.24 * cos(a), 0.62 + 0.24 * sin(a));
      });
      return tube(points, 0.088, paint(color));
    };
    const caps = [-0.24, 0.24].map((x) => prop(new THREE.CylinderGeometry(0.088, 0.088, 0.012, 32), metal(STEEL), x, 0.32));
    const bearing = ball(0.105, metal(STEEL, 0.12));
    const stand = [post(0, -0.17, 0, 0.88, 0.02, metal(BRASS)), rod(v(0, 0.86, -0.18), v(0, 0.86, 0), 0.03, metal(BRASS)), turned([[0, 0.05], [0.38, 0.05], [0.4, 0.03], [0.4, 0], [0, 0]], paint(INK))];
    return toy([arm(0, 0.16, CHALK), arm(0.16, 0.84, TOMATO), arm(0.84, 1, CHALK), ...caps, ...stand, bearing], (t, life) => {
      const lift = life * Math.max(0, sin(t * 2.2)) ** 0.6;
      bearing.position.set(0, 0.155 + 0.08 * lift, 0);
    });
  },

  /** Optics: a lens gathering light to a point. */
  lens() {
    const side: [number, number][] = Array.from({ length: 17 }, (_, i) => [0.32 * sin((i / 16) * (PI / 2)), 0.1 * cos((i / 16) * (PI / 2))]);
    const shape = [...side, ...side.slice(0, -1).reverse().map(([r, y]): [number, number] => [r, -y])];
    const disc = clear(turned(shape, glass('#ffffff', 0.45)));
    disc.rotation.z = PI / 2;
    disc.position.set(-0.12, 0.48, 0);
    const ring = prop(new THREE.TorusGeometry(0.33, 0.024, 16, 64).rotateY(PI / 2), metal(BRASS), -0.12, 0.48);
    const light = paint('#ffcf4a', 0.4);
    const rays = [-0.2, 0, 0.2].flatMap((h) => [rod(v(-0.55, 0.48 + h), v(-0.12, 0.48 + h), 0.012, light), rod(v(-0.12, 0.48 + h), v(0.42, 0.48), 0.012, light)]);
    const spot = ball(0.05, paint(CHALK), 0.42, 0.48);
    return toy([disc, ring, post(-0.12, 0, 0, 0.15, 0.026, metal(BRASS)), turned([[0, 0.05], [0.2, 0.05], [0.22, 0], [0, 0]], paint(INK)).translateX(-0.12), ...rays, spot], (t, life) => spot.scale.setScalar(1 + 0.4 * life * (0.5 + 0.5 * sin(t * 3))));
  },

  /** Waves: a row of balls, each a beat behind the last. */
  wave() {
    const white = paint(CHALK, 0.2);
    const steel = metal(STEEL);
    const count = 11;
    const x = (i: number) => (i / (count - 1) - 0.5) * 1.02;
    const balls = Array.from({ length: count }, (_, i) => ball(0.055, white, x(i)));
    const pins = Array.from({ length: count }, (_, i) => post(x(i), 0, 0, 0.78, 0.008, steel));
    return toy([block(1.16, 0.05, 0.28, wood(), 0, 0.025), ...pins, ...balls], (t) => balls.forEach((one, i) => (one.position.y = 0.44 + 0.22 * sin(i * 0.72 - t * 3.4))));
  },

  /** Modern physics: electrons around a nucleus. */
  atom() {
    const brass = metal(BRASS);
    const core = new THREE.Group();
    core.position.y = 0.47;
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const y = 1 - (i / 8) * 2;
      const r = Math.sqrt(1 - y * y);
      core.add(ball(0.062, paint(i % 2 ? TOMATO : CHALK, 0.2), 0.07 * r * cos(a), 0.07 * y, 0.07 * r * sin(a)));
    }
    const rings = [0, 1, 2].map((i) => {
      const ring = new THREE.Group();
      ring.rotation.set(1.2, 0, (i * PI) / 3, 'ZXY');
      const electron = ball(0.042, paint(CHALK));
      ring.add(prop(new THREE.TorusGeometry(0.41, 0.01, 12, 90), brass), electron);
      core.add(ring);
      return electron;
    });
    return toy([core, post(0, 0, 0, 0.38, 0.016, brass), turned([[0, 0.05], [0.24, 0.05], [0.26, 0], [0, 0]], paint(INK))], (t) => {
      rings.forEach((electron, i) => electron.position.set(0.41 * cos(t * 2.6 + i * 2), 0.41 * sin(t * 2.6 + i * 2), 0));
    });
  },

  /** Electric potential: a contour map you could climb, with a charge rolling down it. */
  hill() {
    const steps = 6;
    const layers = Array.from({ length: steps }, (_, i) => prop(new THREE.CylinderGeometry(0.5 - i * 0.082, 0.5 - i * 0.082, 0.085, 72), paint(i % 2 ? CHALK : COBALT, 0.4), 0, 0.043 + i * 0.085));
    const charge = ball(0.07, paint(TOMATO, 0.15));
    return toy([...layers, charge], (t) => {
      const u = (t * 0.32) % 1;
      const step = Math.min(steps - 1, Math.floor(u * steps));
      const part = u * steps - step;
      const r = 0.05 + (step + part) * 0.078;
      const a = 0.9 - u * 1.6;
      const hop = 0.05 * abs(sin(part * PI));
      charge.position.set(r * cos(a), (steps - step) * 0.085 + 0.07 + hop, r * sin(a));
    });
  },

  /** Capacitors: two plates holding charge apart. */
  plates() {
    const brass = metal(BRASS);
    const plate = (x: number) => prop(new RoundedBoxGeometry(0.045, 0.62, 0.56, 3, 0.02), brass, x, 0.5);
    const [left, right] = [plate(-0.2), plate(0.2)];
    const dots = (x: number, color: string) => Array.from({ length: 9 }, (_, i) => ball(0.04, paint(color, 0.2), x, 0.3 + 0.2 * (i % 3), -0.18 + 0.18 * Math.floor(i / 3)));
    const plus = new THREE.Group().add(left, ...dots(-0.25, TOMATO), post(-0.2, 0, 0, 0.2, 0.02, metal(STEEL)));
    const minus = new THREE.Group().add(right, ...dots(0.25, CHALK), post(0.2, 0, 0, 0.2, 0.02, metal(STEEL)));
    return toy([block(0.95, 0.06, 0.6, wood('#8a5a34', '#4d2d16'), 0, 0.03), plus, minus], (t, life) => {
      const gap = 0.07 * sin(t * 2) * life;
      plus.position.x = -gap;
      minus.position.x = gap;
    });
  },

  /** Induction: a magnet slipping through a coil. */
  coil() {
    const turns = tube(Array.from({ length: 200 }, (_, i) => v(-0.24 + i * 0.0024, 0.4 + 0.24 * cos(i * 0.36), 0.24 * sin(i * 0.36))), 0.018, metal(COPPER));
    const bar = new THREE.Group().add(block(0.3, 0.13, 0.13, paint(TOMATO), -0.15), block(0.3, 0.13, 0.13, paint(CHALK), 0.15));
    const ink = paint(INK);
    return toy([block(0.72, 0.06, 0.44, wood(), 0, 0.03), post(-0.22, 0, 0.05, 0.17, 0.02, ink), post(0.22, 0, 0.05, 0.17, 0.02, ink), turns, bar], (t, life) => bar.position.set(0.3 * sin(t * 2.4) * (0.25 + 0.75 * life), 0.4, 0));
  },
} satisfies Record<string, () => Toy>;

export type ToyName = keyof typeof toys;
