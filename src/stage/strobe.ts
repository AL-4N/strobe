import * as THREE from 'three';
import { overlaps, poseOf, type Pose } from './copies.ts';

const GONE = new THREE.Matrix4().makeScale(0, 0, 0);
const UP = new THREE.Vector3(0, 1, 0);

/** How pale something is: just left behind, and at the very start of the run. */
const COPY = [0.06, 0.42] as const;
const PATH = [0, 0.4] as const;
const LINE = 0.02;
/** The line is laid in pieces this long. Short enough for tight bends, long enough that a long trip doesn't run out of them. */
const PIECE = 0.05;
export const DOT = 0.052;

/**
 * The look of the whole project: a strobe photograph. Every fixed slice of time
 * leaves a copy of the moving object behind, so wide gaps mean fast. A line runs
 * along the path, with a dot at each flash that has no room for a whole copy.
 *
 * Everything pales with age, so the strong end of a trail is where the object is
 * now, and the only one at full color is the real thing.
 *
 * Nothing on screen ever flashes. Real strobe lights can trigger seizures, so
 * exposures only ever add a still object. Keep it that way.
 */
export class Strobe {
  private readonly runs: Run[];
  private last: THREE.Vector3 | undefined;

  /** Keeps the latest run, and `keep - 1` earlier runs faded further toward the paper. */
  constructor(parent: THREE.Object3D, object: THREE.Mesh, paper: THREE.Color, { keep = 3, line = true } = {}) {
    this.runs = Array.from({ length: keep }, () => new Run(parent, object, paper, line));
  }

  /** Starts a new run. The oldest one is wiped. */
  begin() {
    this.runs.unshift(this.runs.pop()!);
    this.last = undefined;
    this.runs[0]!.wipe();
    this.runs.forEach((run, age) => run.age(age));
  }

  /** Hides every run, for close-ups. */
  set visible(on: boolean) {
    for (const run of this.runs) run.visible = on;
  }

  /** Draws the line on to where the object is at this moment. Without a place, the line breaks off. */
  follow(t: number, to?: THREE.Vector3) {
    const [run] = this.runs as [Run];
    run.now = t;
    if (to && this.last) {
      const length = to.distanceTo(this.last);
      if (length < PIECE) return;
      const middle = this.last.clone().add(to).multiplyScalar(0.5);
      const turn = new THREE.Quaternion().setFromUnitVectors(UP, to.clone().sub(this.last).divideScalar(length));
      // A little too long, so a bend has no notch in it.
      run.path.add(new THREE.Matrix4().compose(middle, turn, new THREE.Vector3(1, length + LINE / 2, 1)), t);
    }
    this.last = to?.clone();
  }

  /** Leaves a copy of an object that shares a parent with the trail, or a dot if there's one there already. */
  expose(object: THREE.Mesh, t: number) {
    object.updateMatrix();
    const pose = poseOf(object, object.matrix);
    if (this.runs[0]!.poses.some((other) => overlaps(other, pose))) this.dot(pose, t);
    else this.add(pose, t);
  }

  dot({ center }: Pose, t: number) {
    this.runs[0]!.dots.add(new THREE.Matrix4().setPosition(center), t);
  }

  add(pose: Pose, t: number) {
    const [now, ...earlier] = this.runs as [Run, ...Run[]];
    if (!now.copies.add(pose.matrix, t)) return;
    now.poses.push(pose);
    // Two runs over the same spot would blend into one striped shape, so the new copy replaces the old.
    for (const { copies, poses } of earlier) {
      poses.forEach((other, i) => {
        if (overlaps(other, pose)) copies.hide(i);
      });
    }
  }
}

/** Everything one run leaves behind. */
class Run {
  readonly copies: Shots;
  readonly path: Shots;
  readonly dots: Shots;
  poses: Pose[] = [];
  private readonly look: { now: { value: number }; old: { value: number }; paper: { value: THREE.Color } };

  constructor(parent: THREE.Object3D, object: THREE.Mesh, paper: THREE.Color, line: boolean) {
    this.look = { now: { value: 0 }, old: { value: 0 }, paper: { value: paper } };
    const color = mainColor(object);
    const thread = () => new THREE.MeshStandardMaterial({ color, roughness: 0.6, polygonOffset: true });
    this.copies = new Shots('copies', object.geometry.clone(), (object.material as THREE.Material).clone(), 120, COPY, this.look);
    this.path = new Shots('path', new THREE.CylinderGeometry(LINE, LINE, 1, 10, 1, true), thread(), 960, PATH, this.look);
    this.dots = new Shots('dots', new THREE.SphereGeometry(DOT, 20, 14), thread(), 240, PATH, this.look);
    this.copies.mesh.userData.of = object.uuid;
    parent.add(this.copies.mesh, this.dots.mesh, ...(line ? [this.path.mesh] : []));
  }

  wipe() {
    this.poses = [];
    this.look.now.value = 0;
    for (const { mesh } of [this.copies, this.path, this.dots]) mesh.count = 0;
  }

  /** 0 for the latest run. Older ones are paler, lose their dots, and give way where two lines meet. */
  age(runs: number) {
    this.look.old.value = runs ? 0.25 + 0.2 * runs : 0;
    if (runs) this.dots.mesh.count = 0;
    (this.path.mesh.material as THREE.Material).polygonOffsetUnits = (this.path.mesh.material as THREE.Material).polygonOffsetFactor = runs * 4;
  }

  set now(t: number) {
    this.look.now.value = t;
  }

  set visible(on: boolean) {
    for (const { mesh } of [this.copies, this.path, this.dots]) mesh.visible = on;
  }
}

/** Many copies of one shape, each remembering when in the run it was left. */
class Shots {
  readonly mesh: THREE.InstancedMesh;
  private readonly left: THREE.InstancedBufferAttribute;

  constructor(name: string, geometry: THREE.BufferGeometry, material: THREE.Material, capacity: number, [young, old]: readonly [number, number], run: { now: { value: number }; old: { value: number }; paper: { value: THREE.Color } }) {
    // Comes after vertex colors, so painted models fade evenly. Age mixes in a pale tint
    // of the paper, because the paper itself turns red things on green a muddy brown.
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { uNow: run.now, uOld: run.old, uPaper: run.paper, uFade: { value: new THREE.Vector2(young, old) } });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float left;\nuniform float uNow;\nuniform vec2 uFade;\nvarying float vFade;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = mix(uFade.x, uFade.y, clamp(1.0 - left / max(uNow, 1e-6), 0.0, 1.0));');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uPaper;\nuniform float uOld;\nvarying float vFade;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(mix(diffuseColor.rgb, mix(uPaper, vec3(1.0), 0.65), vFade), uPaper, uOld);');
    };
    this.left = new THREE.InstancedBufferAttribute(new Float32Array(capacity), 1);
    geometry.setAttribute('left', this.left);
    this.mesh = new THREE.InstancedMesh(geometry, material, capacity);
    this.mesh.count = 0;
    this.mesh.name = name;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
  }

  /** Returns false when there's no room left. */
  add(matrix: THREE.Matrix4, t: number) {
    const i = this.mesh.count;
    if (i >= this.left.count) return false;
    this.mesh.setMatrixAt(i, matrix);
    this.left.setX(i, t);
    this.mesh.count++;
    this.mesh.instanceMatrix.needsUpdate = this.left.needsUpdate = true;
    return true;
  }

  hide(i: number) {
    this.mesh.setMatrixAt(i, GONE);
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** The color that covers most of an object, for the line it leaves. */
function mainColor({ geometry, material }: THREE.Mesh) {
  const paint = geometry.getAttribute('color');
  if (!paint) return (material as THREE.MeshStandardMaterial).color;
  const at = geometry.getAttribute('position');
  const area = new Map<string, number>();
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i + 2 < at.count; i += 3) {
    a.fromBufferAttribute(at, i);
    b.fromBufferAttribute(at, i + 1).sub(a);
    c.fromBufferAttribute(at, i + 2).sub(a);
    const key = [paint.getX(i), paint.getY(i), paint.getZ(i)].join();
    area.set(key, (area.get(key) ?? 0) + b.cross(c).length());
  }
  const [most] = [...area].sort((one, other) => other[1] - one[1])[0]!;
  return new THREE.Color().fromArray(most.split(',').map(Number));
}
