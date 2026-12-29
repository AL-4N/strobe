import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/**
 * The one renderer. Browsers limit how many WebGL contexts a page may have, so
 * the unit map and the levels share it and take turns with its canvas.
 */
export interface Studio {
  canvas: HTMLCanvasElement;
  renderer: THREE.WebGLRenderer;
  /** Soft room light, for reflections on paint, brass and glass. */
  room: THREE.Texture;
}

let studio: Studio | undefined;

/** Throws if the browser can't make a WebGL context. */
export function getStudio(): Studio {
  if (studio) return studio;
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  // Rolls bright highlights off gently and leaves paint colors alone.
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.1;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  pmrem.dispose();
  studio = { canvas, renderer, room };
  return studio;
}

/** Frees everything a scene graph put on the graphics card, and empties it. */
export function strike(group: THREE.Object3D) {
  group.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    for (const material of [object.material].flat() as THREE.MeshStandardMaterial[]) {
      material.map?.dispose();
      material.dispose();
    }
    if (object instanceof THREE.InstancedMesh) object.dispose();
  });
  group.clear();
}

interface Reach {
  left: number;
  right: number;
  bottom: number;
  top: number;
}

/**
 * Three lights, no post-processing, so it stays quick on school laptops:
 * a warm key with crisp shadows, a light straight above whose blurred shadow
 * grounds each object, and a cool rim that picks out edges from behind.
 */
export function lights(reach: Reach, from: THREE.Vector3Tuple, mapSize = 4096) {
  const group = new THREE.Group();
  const x = (reach.left + reach.right) / 2;
  const y = (reach.bottom + reach.top) / 2;
  const wide = (reach.right - reach.left) / 2;
  const tall = (reach.top - reach.bottom) / 2;

  const lamp = (color: string, strength: number, offset: THREE.Vector3Tuple) => {
    const light = new THREE.DirectionalLight(color, strength);
    light.position.set(x + offset[0], y + offset[1], offset[2]);
    light.target.position.set(x, y, 0);
    group.add(light, light.target);
    return light;
  };

  const key = lamp('#fff1de', 2.5, from);
  key.castShadow = true;
  key.shadow.mapSize.set(mapSize, mapSize / 2);
  key.shadow.radius = 3.5;
  key.shadow.normalBias = 0.02;
  const reachOut = Math.hypot(...from);
  Object.assign(key.shadow.camera, { left: -wide - 4, right: wide + 4, bottom: -tall - 4, top: tall + 4, near: 0.5, far: reachOut * 2.5 });

  const above = lamp('#ffffff', 0.75, [0, tall + 12, 0.01]);
  above.castShadow = true;
  above.shadow.mapSize.set(1024, 512);
  above.shadow.radius = 9;
  above.shadow.normalBias = 0.05;
  Object.assign(above.shadow.camera, { left: -wide - 3, right: wide + 3, bottom: -6, top: 6, near: 0.5, far: tall * 2 + 20 });

  lamp('#cfdcff', 0.8, [9, 7, -8]);
  return group;
}
