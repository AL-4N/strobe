import * as THREE from 'three';

export const FOV = 24;

export interface View {
  /** The point being looked at. It is always on the z = 0 plane. */
  x: number;
  y: number;
  distance: number;
  /** Where that point lands on screen, from -1 to 1 each way. */
  atX: number;
  atY: number;
  /** How far the camera stands to the side and above, per unit of distance. */
  side: number;
  raise: number;
  /** 0 measures, 1 walks around. In between is the move from one to the other. */
  turn: number;
  /** Where you have walked to, in radians. Only used when `turn` is above 0. */
  yaw: number;
  pitch: number;
}

const AHEAD = new THREE.Quaternion();

/**
 * Aims the camera so depth is obvious and measurements still hold.
 *
 * To measure, the camera stands off to one side but keeps facing straight ahead,
 * and the lens slides across to compensate, the way architects photograph
 * buildings. You see the sides and tops of things, yet everything in the z = 0
 * plane, where all the motion happens, is drawn exactly to scale. Moving the
 * camera shifts what is nearer or farther and leaves that plane perfectly still.
 */
export function aim(camera: THREE.PerspectiveCamera, view: View) {
  const target = new THREE.Vector3(view.x, view.y, 0);
  const measuring = new THREE.Vector3(view.side, view.raise, 1);
  const walking = new THREE.Vector3(
    Math.sin(view.yaw) * Math.cos(view.pitch),
    Math.sin(view.pitch),
    Math.cos(view.yaw) * Math.cos(view.pitch),
  );
  camera.position.copy(target).addScaledVector(measuring.lerp(walking, view.turn), view.distance);

  const facing = new THREE.Matrix4().lookAt(camera.position, target, camera.up);
  camera.quaternion.copy(AHEAD).slerp(new THREE.Quaternion().setFromRotationMatrix(facing), view.turn);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();

  // Slide the lens so the target lands where it was asked to.
  const seen = target.applyMatrix4(camera.matrixWorldInverse);
  const lens = camera.projectionMatrix.elements;
  lens[8] = -view.atX - (lens[0]! * seen.x) / seen.z;
  lens[9] = -view.atY - (lens[5]! * seen.y) / seen.z;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

/** Distance at which one screen height covers `height` world units. */
export const distanceFor = (height: number, fov = FOV) => height / (2 * Math.tan(THREE.MathUtils.degToRad(fov) / 2));
