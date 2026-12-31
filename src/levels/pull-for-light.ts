import * as THREE from 'three';
import { block, disc, flat, Link, table, Tag, v } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, post, prop } from '../stage/props.ts';
import { Rails } from '../stage/rails.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

/** Distance between the rails, in metres. */
const GAP = 0.5;
/** How far the rod is pulled, in metres. */
const RUN = 3;
const [START, SCALE, LOAD] = [-0.75, 1.65, -2.5];
/** The lamp burns out above this many watts. */
const BURNS = 6;
const SHOW = { speed: 6, field: 0.8, lamp: 2 };

export function generator(speed: number, field: number, lamp: number) {
  const emf = field * GAP * speed;
  const current = emf / lamp;
  return { emf, current, power: emf * current, pull: field * current * GAP };
}

export default defineLevel({
  id: 'pull-for-light',
  title: 'Pull for light',
  brief: 'There’s no battery here. Pull the rod along the rails, through the magnetic field, and light the lamp. Above 6\u00a0W it burns out.',
  verb: 'Pull',
  overlayLabel: 'Force arrows',
  every: 0.04,
  pace: 0.45,
  controls: {
    speed: { label: 'Speed', symbol: 'v', unit: 'm/s', min: 2, max: 10, step: 0.1, start: 4 },
    field: { label: 'Field', symbol: 'B', unit: 'T', min: 0.1, max: 1, step: 0.01, start: 0.5 },
    lamp: { label: 'Lamp', symbol: 'R', unit: 'Ω', min: 2, max: 10, step: 0.5, start: 4 },
  },
  goals: [
    { id: 'three', text: 'Light the lamp at 3 W' },
    { id: 'easy', text: 'Do it pulling with 0.4 N or less' },
    { id: 'slow', text: 'Do it at 5 m/s or slower' },
  ],
  steps: {
    default: [
      {
        title: 'Moving metal makes a voltage',
        text: 'The rod is full of charge that can move. Pull the rod through the field and that charge gets pushed along it, up toward the top rail.',
        sheet: ['magnetForce'],
        view: 'rod',
        values: SHOW,
        at: 0.4,
        ask: {
          question: 'There’s no battery. What drives the current through the lamp?',
          choices: ['The field pushing charge along the moving rod', 'The rod rubbing on the rails', 'Charge stored in the lamp'],
          right: 0,
          because: 'Stop the rod and the lamp goes out, however strong the magnet is. Only charge that moves gets pushed.',
        },
      },
      {
        title: 'Count the crosses',
        text: 'As the rod moves, the loop grows and takes in more field. The faster the flux through the loop changes, the bigger the voltage.',
        sheet: ['magneticFlux', 'faraday', 'movingRod'],
        math: 'ℰ = {BLΔx}/{Δt} = BLv',
        view: 'whole',
        values: SHOW,
        at: 0.3,
        scrub: 'Pull the rod',
      },
      {
        title: 'What the lamp gets',
        text: 'That voltage drives a current around the loop, and the current heats the lamp. Twice the speed gives twice the voltage and four times the power.',
        sheet: ['ohm', 'electricPower'],
        math: 'P = ℰ^2/R',
        view: 'lamp',
        values: SHOW,
        at: 0.5,
      },
      {
        title: 'The rod pulls back',
        text: 'Now the rod carries a current, so the field pushes on it too, and always against the motion. That’s Lenz’s law: the current fights the change that made it.',
        sheet: ['wireForce'],
        math: 'F = BIL = {B^2 L^2 v}/R',
        view: 'rod',
        values: SHOW,
        at: 0.6,
      },
      {
        title: 'Your pull pays for the light',
        text: 'At a steady speed your pull matches the push of the field, and the work you do each second is exactly the power in the lamp. No light comes for free.',
        math: 'Fv = I^2 R',
        view: 'whole',
        values: { speed: 10, field: 0.6, lamp: 3 },
        at: 0.8,
      },
    ],
  },
  plan({ speed, field, lamp }) {
    const { power, pull } = generator(speed, field, lamp);
    const burns = power > BURNS;
    const three = near(power, 3, 0.1);
    const time = RUN / speed;
    const pops = time * 0.45;
    return {
      time,
      at: (t) => ({ x: Math.min(RUN, speed * t), on: burns && t > pops ? 0 : t > 0 && t < time ? 1 : 0, gone: burns ? Math.min(t, pops) : t, burned: burns && t > pops }),
      sounds: [{ at: 0, play: 'scrape', loud: 0.5, last: time }, ...(burns ? [{ at: pops, play: 'crack' as const, loud: 0.8 }] : [])],
      result: {
        headline: burns ? `${power.toFixed(1)} W burned out the lamp` : `The lamp glowed at ${power.toFixed(power < 1 ? 2 : 1)} W`,
        met: met({ three, easy: three && pull <= 0.4 + 1e-9, slow: three && speed <= 5 + 1e-9 }),
      },
    };
  },
  rig(stage) {
    table(stage, -3.7, 5.9, { light: -3.2, height: 3.3 });
    const rails = new Rails(stage, { from: -1.3, to: 4.75, load: LOAD });
    const { middle } = rails;
    const warm = new THREE.MeshPhysicalMaterial({ color: '#fff6dd', emissive: '#ffb52e', emissiveIntensity: 0, roughness: 0.1, clearcoat: 1 });
    const halo = new THREE.Mesh(new THREE.CircleGeometry(1.15, 48), flat('#ffd36b', 0.01));
    halo.position.set(LOAD, middle + 0.12, -0.45);
    const ohms = new Tag(0.32, { wide: 3 }).at(LOAD, middle - 0.95, 0.35);
    const cord = new Link(0.022, paint(INK));
    stage.props.add(
      prop(new THREE.SphereGeometry(0.36, 40, 28), warm, LOAD, middle + 0.12), prop(new THREE.CylinderGeometry(0.17, 0.2, 0.36, 36), metal(BRASS), LOAD, middle - 0.38), halo, ohms.mesh, cord.mesh,
      post(5.3, 0, 0, middle + 0.3, 0.06, metal(BRASS)), disc(0.32, 0.1, paint(INK), 5.3, 0.05),
      prop(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 48).rotateX(Math.PI / 2), paint(CHALK), 5.3, middle, 0.1), block(0.5, 0.06, 0.2, paint(INK), 5.3, middle, 0.12),
    );
    const at = (x: number) => START + x * SCALE;
    const pushes = (x: number, on: number, { speed, field, lamp }: typeof SHOW) => {
      const { pull, current } = generator(speed, field, lamp);
      const long = 0.25 + Math.min(1.2, pull * 0.9);
      const go = arrow('velocity', at(x), middle + 0.75, 0.35 + speed * 0.09, 0);
      return on ? [go, arrow('push', at(x), middle, long, 0), arrow('induced', at(x), middle, -long, 0, 'BIL'), arrow('current', at(x), middle - 1, 0, 0.25 + Math.min(0.6, current * 0.4), 'I')] : [go];
    };
    const all = { left: -3.55, right: 5.75, bottom: -0.65, top: 4.45 };
    return {
      bounds: all,
      trail: [rails.rod],
      draw({ x, on, gone, burned }, { speed, field, lamp }) {
        const { power, current } = generator(speed, field, lamp);
        rails.draw(at(x), field, gone * current * 9, on ? 0.3 + current * 0.7 : 0);
        warm.emissiveIntensity = on * Math.min(2, 0.12 + power * 0.3);
        warm.color.set(burned ? '#5b5668' : '#fff6dd');
        (halo.material as THREE.MeshBasicMaterial).opacity = Math.max(0.01, on * Math.min(0.75, power * 0.14));
        ohms.text = `${lamp} Ω`;
        cord.set(v(at(x), middle), v(5.3, middle));
      },
      readouts: (_, { speed, field, lamp }) => {
        const { power, pull } = generator(speed, field, lamp);
        return [
          { label: 'Power', value: `${power.toFixed(2)} W`, amount: power / BURNS },
          { label: 'Your pull', value: `${pull.toFixed(2)} N`, amount: pull / 1.5 },
        ];
      },
      forces: ({ x, on }, values) => pushes(x, on, values),
      views: {
        rod: ({ x, on }, values) => ({ focus: around(at(x), middle, 3), forces: pushes(x, on, values) }),
        whole: ({ x, on }, values) => ({ focus: { ...all, bottom: 0, center: true }, forces: pushes(x, on, values) }),
        lamp: ({ on }, { speed, field, lamp }) => ({ focus: around(LOAD + 0.5, middle, 3.4), forces: on ? [arrow('current', LOAD + 1.1, 3.45, -0.5 - Math.min(0.5, generator(speed, field, lamp).current * 0.3), 0, 'I')] : [] }),
      },
    };
  },
});
