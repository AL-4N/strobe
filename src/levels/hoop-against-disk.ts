import * as THREE from 'three';
import { G, rad } from '../physics/constants.ts';
import { COBALT, flag, painted, table, TOMATO } from '../stage/parts.ts';
import { CHALK, INK, prop, wood } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

const SLOPE = rad(15);
const RUN = 5.6;
const LEFT = -0.3;
const TOP = 1.75;
const BACK_SIZE = 0.25;
const NAMES = ['Ball', 'Disk', 'Hoop'];
/** Rotational inertia as a fraction of mass times radius squared. */
export const BETA = [2 / 5, 1 / 2, 1];
export const rolling = (beta: number) => (G * Math.sin(SLOPE)) / (1 + beta);
const SHOW = { front: 2, size: 0.25, back: 1 };

/** Rolls along z = 0. Spots and spokes show the spin. */
function roller(kind: number, color: string) {
  const spots = (r: number, z: number): [THREE.BufferGeometry, string][] =>
    [0, 1, 2].map((i) => [new THREE.CylinderGeometry(0.17, 0.17, 0.06, 24).rotateX(Math.PI / 2).translate(r * Math.cos(i * 2.094), r * Math.sin(i * 2.094), z), CHALK]);
  if (kind === 0) {
    return painted([
      [new THREE.SphereGeometry(1, 48, 32), color],
      [new THREE.TorusGeometry(0.985, 0.045, 12, 64).rotateY(Math.PI / 2), CHALK],
      [new THREE.TorusGeometry(0.985, 0.045, 12, 64).rotateX(Math.PI / 2), CHALK],
    ]);
  }
  if (kind === 1) return painted([[new THREE.CylinderGeometry(1, 1, 0.9, 64).rotateX(Math.PI / 2), color], ...spots(0.58, 0.44)]);
  return painted([
    [new THREE.TorusGeometry(0.9, 0.1, 20, 72).scale(1, 1, 3.6), color],
    ...[0, 1].map((i): [THREE.BufferGeometry, string] => [new THREE.BoxGeometry(1.8, 0.05, 0.05).rotateZ(i * (Math.PI / 2)), INK]),
  ]);
}

export default defineLevel({
  id: 'hoop-against-disk',
  title: 'Hoop against disk',
  brief: 'Two shapes roll down the same ramp without slipping. Pick yours, pick a rival, and see who is first.',
  verb: 'Race',
  overlayLabel: 'Force arrows',
  every: 0.3,
  controls: {
    front: { label: 'Your shape', symbol: '', unit: '', min: 0, max: 2, step: 1, start: 2, names: NAMES },
    size: { label: 'Your radius', symbol: 'r', unit: 'm', min: 0.15, max: 0.4, step: 0.05, start: 0.25 },
    back: { label: 'Rival', symbol: '', unit: '', min: 0, max: 2, step: 1, start: 1, names: NAMES },
  },
  goals: [
    { id: 'win', text: 'Win a race against a disk' },
    { id: 'tie', text: 'Tie, using a different size from your rival' },
    { id: 'small', text: 'Beat a hoop with your smallest wheel' },
  ],
  steps: {
    default: [
      {
        title: 'Three forces on the hoop',
        text: 'Gravity acts at the center and the ramp pushes back. Friction acts at the rim, up the slope. It’s the only force that can turn the hoop, because the other two aim straight through the center.',
        sheet: ['torque', 'angularNewton'],
        math: 'rF_f = Iα',
        view: 'wheel',
        values: SHOW,
        at: 0.3,
        ask: {
          question: 'A hoop and a solid disk start together. Same mass, same size. Which one wins?',
          choices: ['Hoop', 'Disk', 'Tie'],
          right: 1,
          because: 'The hoop keeps all its mass out at the rim, so it’s harder to get spinning.',
        },
      },
      {
        title: 'Energy has two jobs',
        text: 'The height each shape loses becomes motion, but some of it goes into spinning. What goes into spin isn’t there to move the shape along.',
        sheet: ['height', 'kinetic', 'spinEnergy'],
        math: 'mgh = 1/2 mv^2 + 1/2 Iω^2',
        view: 'race',
        values: SHOW,
        at: 0.6,
        scrub: 'Run the race',
      },
      {
        title: 'Rolling ties the two together',
        text: 'With no slipping, *v = rω*. Write the inertia as *βmr²* and both the mass and the radius cancel. Only the shape number *β* is left: 2/5 for a ball, 1/2 for a disk, 1 for a hoop.',
        sheet: ['rolling'],
        math: ['v = rω,  I = βmr^2', 'a = {g sin θ}/{1 + β}'],
        view: 'wheel',
        values: { front: 1, size: 0.4, back: 1 },
        at: 0.3,
      },
      {
        title: 'Size doesn’t matter',
        text: 'A big disk and a small one tie. The small one spins faster, but the energy splits the same way.',
        math: 'v = sqrt{{2gh}/{1 + β}}',
        view: 'race',
        values: { front: 1, size: 0.15, back: 1 },
        at: 1,
        scrub: 'Run the race',
      },
    ],
  },
  plan({ front, size, back }) {
    const [a, b] = [rolling(BETA[front]!), rolling(BETA[back]!)];
    const [mine, theirs] = [Math.sqrt((2 * RUN) / a), Math.sqrt((2 * RUN) / b)];
    const tie = front === back;
    const win = mine < theirs - 1e-9;
    return {
      time: Math.max(mine, theirs),
      at: (t) => ({ front: Math.min(RUN, 0.5 * a * t * t), back: Math.min(RUN, 0.5 * b * t * t), v: t < mine ? a * t : 0, rival: t < theirs ? b * t : 0 }),
      sounds: [{ at: 0, play: 'scrape', loud: 0.4, last: Math.max(mine, theirs) }, { at: mine, play: 'ping', pitch: 880 }, { at: theirs, play: 'ping', pitch: 660, loud: 0.7 }],
      result: {
        headline: tie ? 'A tie' : `Your ${NAMES[front]!.toLowerCase()} ${win ? 'won' : 'lost'} by ${Math.abs(mine - theirs).toFixed(2)} s`,
        met: met({ win: win && back === 1, tie: tie && !near(size, BACK_SIZE, 0.01), small: win && back === 2 && size <= 0.15 + 1e-6 }),
      },
    };
  },
  rig(stage) {
    table(stage, -1.2, 7, { light: 6.4, height: 2.9, depth: 2.4 });
    const long = RUN + 1.1;
    const wedge = new THREE.Shape().moveTo(LEFT - 0.5, 0).lineTo(LEFT - 0.5, TOP + 0.5 * Math.tan(SLOPE)).lineTo(LEFT - 0.5 + long * Math.cos(SLOPE), TOP + 0.5 * Math.tan(SLOPE) - long * Math.sin(SLOPE)).lineTo(LEFT - 0.5 + long * Math.cos(SLOPE), 0).lineTo(LEFT - 0.5, 0);
    stage.props.add(prop(new THREE.ExtrudeGeometry(wedge, { depth: 1.9, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 }), wood('#e7bf87', '#a06a35', 0.25), 0, 0, -1.35));
    /** Center of a shape of this radius after rolling `s` down the ramp. */
    const place = (s: number, r: number) => ({ x: LEFT + s * Math.cos(SLOPE) + r * Math.sin(SLOPE), y: TOP - s * Math.sin(SLOPE) + r * Math.cos(SLOPE) + 0.02 });
    const finish = flag(place(RUN, 0).x, place(RUN, 0).y + 1.25, TOMATO, -1.25);
    const mine = NAMES.map((_, kind) => roller(kind, TOMATO));
    const theirs = NAMES.map((_, kind) => roller(kind, COBALT));
    stage.props.add(finish, ...mine, ...theirs);
    const pushes = (s: number, { front, size }: typeof SHOW) => {
      const { x, y } = place(s, size);
      const f = (Math.sin(SLOPE) * BETA[front]!) / (1 + BETA[front]!);
      return [
        arrow('gravity', x, y, 0, -0.8),
        arrow('normal', x - size * Math.sin(SLOPE), y - size * Math.cos(SLOPE), 0.8 * Math.cos(SLOPE) * Math.sin(SLOPE), 0.8 * Math.cos(SLOPE) ** 2),
        arrow('friction', x - size * Math.sin(SLOPE), y - size * Math.cos(SLOPE), -3 * f * Math.cos(SLOPE), 3 * f * Math.sin(SLOPE)),
      ];
    };
    const all = { left: -1.1, right: 6.8, bottom: -0.7, top: 3.3 };
    return {
      trail: [...mine, ...theirs],
      bounds: all,
      draw(state, { front, size, back }) {
        const pose = (set: typeof mine, kind: number, s: number, r: number, z: number) =>
          set.forEach((one, i) => {
            one.visible = i === kind;
            const { x, y } = place(s, r);
            one.position.set(x, y, z);
            one.scale.setScalar(r);
            one.rotation.z = -s / r;
          });
        pose(mine, front, state.front, size, 0);
        pose(theirs, back, state.back, BACK_SIZE, -0.85);
      },
      readouts: ({ v, rival }) => [
        { label: 'Your speed', value: `${v.toFixed(1)} m/s`, amount: v / 5 },
        { label: 'Rival’s speed', value: `${rival.toFixed(1)} m/s`, amount: rival / 5 },
      ],
      forces: ({ front }, values) => pushes(front, values),
      views: {
        wheel: ({ front }, values) => {
          const { x, y } = place(front, values.size);
          return { focus: around(x, y, 2.3), forces: pushes(front, values) };
        },
        race: () => ({ focus: { ...all, center: true }, forces: [] }),
      },
    };
  },
});
