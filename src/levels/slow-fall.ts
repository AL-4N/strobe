import * as THREE from 'three';
import { G } from '../physics/constants.ts';
import { block, clear, COBALT, COPPER, disc, glass, painted, table, Tag, TOMATO } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, post, prop, STEEL, turned } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

const LENGTH = 0.4;
/** Scene metres per metre. */
const SCALE = 9;
const FOOT = 0.45;
const PIPES = [
  { name: 'Copper', conducts: 1, color: COPPER },
  { name: 'Aluminum', conducts: 0.59, color: '#cfd4de' },
  { name: 'Plastic', conducts: 0, color: '#ffffff' },
];
const SHOW = { pipe: 0, wall: 4, strength: 1 };

/** Steady speed in m/s. It drops with how well the pipe conducts, how thick it is and the square of the magnet's strength. */
export const steady = (pipe: number, wall: number, strength: number) => {
  const grip = PIPES[pipe]!.conducts * wall * strength * strength;
  return grip ? 0.4 / grip : Infinity;
};

export default defineLevel({
  id: 'slow-fall',
  title: 'Slow fall',
  brief: 'A magnet and a brass slug drop through the same kind of pipe. Neither sticks to it. Set how slowly the magnet falls.',
  verb: 'Drop both',
  overlayLabel: 'Force arrows',
  controls: {
    pipe: { label: 'Pipe', symbol: '', unit: '', min: 0, max: 2, step: 1, start: 0, names: PIPES.map(({ name }) => name) },
    wall: { label: 'Wall', symbol: 'w', unit: 'mm', min: 1, max: 5, step: 0.5, start: 2 },
    strength: { label: 'Magnet', symbol: 'B', unit: 'T', min: 0.6, max: 1.5, step: 0.1, start: 1.3 },
  },
  goals: [
    { id: 'ten', text: 'Make the magnet drift down at 10 cm/s' },
    { id: 'aluminum', text: 'Do it with the aluminum pipe' },
    { id: 'free', text: 'Make the magnet land together with the slug' },
  ],
  steps: {
    default: [
      {
        title: 'The pipe sees a changing field',
        text: 'As the magnet falls, the flux through each ring of pipe below it grows, and the flux through each ring above it shrinks. Changing flux drives a current around the ring.',
        sheet: ['magneticFlux'],
        math: 'abs{ℰ} = abs{{dΦ_B}/{dt}}',
        view: 'magnet',
        values: SHOW,
        at: 0.45,
        ask: {
          question: 'Copper isn’t magnetic. So what slows the magnet down?',
          choices: ['It rubs on the pipe', 'Currents in the copper push back', 'Trapped air'],
          right: 1,
          because: 'The slug has the same size and falls just as fast as it would outside. Only the moving magnet stirs up currents.',
        },
      },
      {
        title: 'The currents fight the change',
        text: 'The ring below becomes a magnet that pushes up. The ring above becomes one that pulls up. Both are against the motion. That is Lenz’s law, and it’s what the minus sign means.',
        sheet: ['faraday'],
        math: 'I = ℰ/R',
        view: 'magnet',
        values: SHOW,
        at: 0.6,
      },
      {
        title: 'Faster fall, stronger push',
        text: 'The faster it falls, the faster the flux changes and the bigger the currents. The upward push grows until it matches gravity, and then the speed holds steady.',
        math: 'm {dv}/{dt} = mg - bv',
        view: 'magnet',
        values: SHOW,
        at: 0.02,
        scrub: 'Move the magnet',
      },
      {
        title: 'Better pipe, slower fall',
        text: 'A better conductor or a thicker wall lets more current flow. A stronger magnet helps twice: it drives more current, and it pushes harder on that current.',
        math: 'v_t ∝ 1/{σ w B^2}',
        view: 'both',
        values: { pipe: 1, wall: 3, strength: 1.5 },
        at: 0.5,
        scrub: 'Move the magnet',
      },
      {
        title: 'Where the energy goes',
        text: 'The magnet loses height without gaining speed. The energy goes into the currents and warms the pipe a little.',
        sheet: ['electricPower'],
        math: 'mgv = I^2 R',
        view: 'both',
        values: SHOW,
        at: 0.7,
      },
    ],
  },
  plan({ pipe, wall, strength }) {
    const top = steady(pipe, wall, strength);
    const free = !Number.isFinite(top);
    const slug = Math.sqrt((2 * LENGTH) / G);
    const tau = free ? 0 : top / G;
    const fallen = (t: number) => (free ? 0.5 * G * t * t : top * (t - tau * (1 - Math.exp(-t / tau))));
    let time = slug;
    if (!free) while (fallen(time) < LENGTH) time += 0.005;
    return {
      time,
      at: (t) => ({ d: Math.min(LENGTH, fallen(t)), v: free ? G * t : top * (1 - Math.exp(-t / tau)), slug: Math.min(LENGTH, 0.5 * G * t * t), t }),
      sounds: [{ at: slug, play: 'thud' }, { at: time, play: 'thud', loud: 0.6 }],
      result: {
        headline: free ? 'They landed together' : `The magnet took ${time.toFixed(1)} s, at ${(top * 100).toFixed(1)} cm/s`,
        met: met({ ten: near(top, 0.1, 0.003), aluminum: near(top, 0.1, 0.003) && pipe === 1, free }),
      },
    };
  },
  rig(stage) {
    table(stage, -3.1, 3.9, { light: 3.4, height: 3.6 });
    const tall = LENGTH * SCALE + 0.35;
    const [LEFT, RIGHT] = [-0.9, 1.5];
    const top = FOOT + LENGTH * SCALE;
    // Each pipe is cut open at the front so you can watch.
    const pipes = PIPES.map(({ color, conducts }) => {
      const group = new THREE.Group();
      for (const x of [LEFT, RIGHT]) {
        const material = conducts ? metal(color, 0.3) : glass('#ffffff', 0.35);
        material.side = THREE.DoubleSide;
        const shell = prop(new THREE.CylinderGeometry(0.5, 0.5, tall, 64, 1, true, Math.PI * 0.36, Math.PI * 1.28), material, x, FOOT + tall / 2 - 0.1);
        const outer = prop(new THREE.CylinderGeometry(1, 1, tall, 64, 1, true, Math.PI * 0.36, Math.PI * 1.28), material, x, FOOT + tall / 2 - 0.1);
        const caps = [0, Math.PI].map(() => prop(new THREE.BoxGeometry(1, tall, 0.012), material, x, FOOT + tall / 2 - 0.1));
        if (!conducts) for (const one of [shell, outer, ...caps]) clear(one);
        group.add(shell, outer, ...caps);
        outer.name = 'outer';
        caps.forEach((cap, i) => (cap.name = `cap${i}`));
      }
      stage.props.add(group);
      return group;
    });
    const magnet = painted([
      [new THREE.CylinderGeometry(0.34, 0.34, 0.26, 56).translate(0, 0.13, 0), TOMATO], [new THREE.CylinderGeometry(0.34, 0.34, 0.26, 56).translate(0, -0.13, 0), COBALT],
      [new THREE.CylinderGeometry(0.343, 0.343, 0.03, 56), CHALK],
    ]);
    ['N', 'S'].forEach((letter, i) => { const one = new Tag(0.24, { wide: 1, plate: '', ink: CHALK }).at(0, i ? -0.14 : 0.14, 0.35); one.text = letter; magnet.add(one.mesh); });
    const slug = turned([[0, -0.26], [0.32, -0.26], [0.34, -0.24], [0.34, 0.24], [0.32, 0.26], [0, 0.26]], metal(BRASS));
    // Currents in the pipe wall, brighter where they are stronger.
    const rings = [-1.05, -0.62, 0.62, 1.05].map((away) => {
      const material = new THREE.MeshBasicMaterial({ color: away < 0 ? '#ffd23f' : '#4fe0ff', transparent: true });
      const ring = clear(new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.035, 12, 72).rotateX(Math.PI / 2), material));
      stage.props.add(ring);
      return { away, ring, material };
    });
    stage.props.add(
      magnet, slug, ...[LEFT, RIGHT].flatMap((x) => [disc(0.72, 0.12, paint('#fff7e6', 0.9), x, 0.06), post(x, -0.85, 0, top, 0.045, metal(STEEL)), block(0.1, 0.08, 0.5, metal(STEEL), x, top - 0.3, -0.65), disc(0.3, 0.07, paint(INK), x, 0.035, -0.85)]),
    );
    const names = [new Tag(0.28, { wide: 4 }).at(LEFT, 0.2, 0.75), new Tag(0.28, { wide: 4 }).at(RIGHT, 0.2, 0.75)];
    names[0]!.text = 'magnet';
    names[1]!.text = 'brass slug';
    stage.props.add(...names.map((one) => one.mesh));
    const height = (d: number) => top - d * SCALE + 0.05;
    const pair = (d: number, v: number, { pipe, wall, strength }: typeof SHOW) => {
      const ratio = Number.isFinite(steady(pipe, wall, strength)) ? v / steady(pipe, wall, strength) : 0;
      return [arrow('gravity', LEFT, height(d), 0, -0.85), ...(ratio > 0.02 ? [arrow('induced', LEFT, height(d), 0, 0.85 * ratio, 'F_mag')] : [])];
    };
    return {
      bounds: { left: -2.9, right: 3.7, bottom: -0.7, top: 4.6 },
      draw({ d, v, slug: gone }, { pipe, wall, strength }) {
        const outside = 0.5 + wall * 0.04;
        pipes.forEach((group, i) => {
          group.visible = i === pipe;
          group.children.forEach((child) => {
            if (child.name === 'outer') child.scale.set(outside, 1, outside);
            const side = child.name === 'cap0' ? 1 : child.name === 'cap1' ? -1 : 0;
            if (!side) return;
            // The cut faces, at the two edges of the opening.
            const a = Math.PI * 0.36;
            const middle = (0.5 + outside) / 2;
            const base = child.position.x > 0.3 ? RIGHT : LEFT;
            child.position.set(base + side * Math.sin(a) * middle, child.position.y, Math.cos(a) * middle);
            child.scale.x = outside - 0.5;
            child.rotation.y = side * (a - Math.PI / 2);
          });
        });
        magnet.position.set(LEFT, height(d), 0);
        magnet.scale.setScalar(0.82 + strength * 0.12);
        slug.position.set(RIGHT, height(gone), 0);
        const steadySpeed = steady(pipe, wall, strength);
        const share = Number.isFinite(steadySpeed) ? Math.min(1, v / steadySpeed) : 0;
        for (const { away, ring, material } of rings) {
          const y = height(d) + away;
          ring.position.set(LEFT, y, 0);
          ring.visible = share > 0.02 && y > FOOT - 0.05 && y < FOOT + tall - 0.15;
          material.opacity = share * (Math.abs(away) < 0.8 ? 0.95 : 0.45);
        }
      },
      readouts: ({ v, t }) => [
        { label: 'Magnet’s speed', value: v >= 1 ? `${v.toFixed(1)} m/s` : `${(v * 100).toFixed(1)} cm/s`, amount: v / 0.6 },
        { label: 'Time', value: `${t.toFixed(1)} s`, amount: t / 8 },
      ],
      forces: ({ d, v }, values) => pair(d, v, values),
      views: {
        magnet: ({ d, v }, values) => ({ focus: around(LEFT + 0.2, height(d), 2.7), forces: pair(d, v, values) }),
        both: ({ d, v }, values) => ({ focus: { left: -2.7, right: 3.3, bottom: 0, top: 4.5, center: true }, forces: pair(d, v, values) }),
      },
    };
  },
});
