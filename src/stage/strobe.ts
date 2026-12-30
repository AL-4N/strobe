import * as THREE from 'three';
import { overlaps, poseOf, type Pose } from './copies.ts';

const GONE = new THREE.Matrix4().makeScale(0, 0, 0);

/**
 * The look of the whole project: a strobe photograph. Every fixed slice of time
 * leaves a solid copy of the moving object behind, so wide gaps mean fast.
 *
 * Nothing on screen ever flashes. Real strobe lights can trigger seizures, so
 * exposures only ever add a still object. Keep it that way.
 */
export class Strobe {
  private readonly shots: { mesh: THREE.InstancedMesh; fade: { value: number }; poses: Pose[] }[];

  /** Keeps the latest run at full color, and `keep - 1` earlier runs faded toward the paper. */
  constructor(parent: THREE.Object3D, object: THREE.Mesh, paper: THREE.Color, keep = 3, capacity = 120) {
    this.shots = Array.from({ length: keep }, () => {
      const fade = { value: 0 };
      const material = (object.material as THREE.Material).clone();
      // Mixes in the paper after vertex colors, so painted models fade evenly.
      material.onBeforeCompile = (shader) => {
        shader.uniforms.uFade = fade;
        shader.uniforms.uPaper = { value: paper };
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform float uFade;\nuniform vec3 uPaper;')
          .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, uPaper, uFade);');
      };
      const mesh = new THREE.InstancedMesh(object.geometry.clone(), material, capacity);
      mesh.count = 0;
      mesh.name = 'copies';
      mesh.userData.of = object.uuid;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      parent.add(mesh);
      return { mesh, fade, poses: [] };
    });
  }

  /** Starts a new run. The oldest one is wiped. */
  begin() {
    this.shots.unshift(this.shots.pop()!);
    this.shots[0]!.mesh.count = 0;
    this.shots[0]!.poses = [];
    this.shots.forEach((shot, age) => (shot.fade.value = age === 0 ? 0 : 0.42 + 0.2 * age));
  }

  /** Hides every run, for close-ups. */
  set visible(on: boolean) {
    for (const { mesh } of this.shots) mesh.visible = on;
  }

  /** Leaves a copy of an object that shares a parent with the trail, unless one is already there. */
  expose(object: THREE.Mesh) {
    object.updateMatrix();
    const pose = poseOf(object, object.matrix);
    if (!this.shots[0]!.poses.some((other) => overlaps(other, pose))) this.add(pose);
  }

  add(pose: Pose) {
    const [now, ...earlier] = this.shots as [(typeof this.shots)[0], ...typeof this.shots];
    if (now.mesh.count >= now.mesh.instanceMatrix.count) return;
    now.mesh.setMatrixAt(now.mesh.count++, pose.matrix);
    now.mesh.instanceMatrix.needsUpdate = true;
    now.poses.push(pose);
    // Two runs over the same spot would blend into one striped shape, so the new copy replaces the old.
    for (const { mesh, poses } of earlier) {
      poses.forEach((other, i) => {
        if (!overlaps(other, pose)) return;
        mesh.setMatrixAt(i, GONE);
        mesh.instanceMatrix.needsUpdate = true;
      });
    }
  }
}
