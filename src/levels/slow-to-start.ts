import * as THREE from 'three';
import { along, Beads, Board, block, COBALT, Coil, COPPER, flat, Link, sample, table, Tag, TOMATO, Trace, v } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, post, prop, turned } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

const SUPPLY = 12;
/** The lamp comes on once this many amps flow. */
const NEEDS = 1;
const LOOP = [v(-3.1, 0.75), v(-3.1, 3.3), v(1.5, 3.3), v(1.5, 0.75), v(-3.1, 0.75)];
const COIL = { x: -0.8, y: 3.3, half: 1 };
const SHOW = { coil: 3, resistance: 6 };

export const current = (coil: number, resistance: number, t: number) => (SUPPLY / resistance) * (1 - Math.exp((-t * resistance) / coil));
/** When the current first reaches what the lamp needs. */
export const lightsAt = (coil: number, resistance: number) => (-coil / resistance) * Math.log(1 - (NEEDS * resistance) / SUPPLY);

export default defineLevel({
  id: 'slow-to-start',
  title: 'Slow to start',
  brief: 'A coil fights any change in its current. The lamp comes on when the current reaches 1 A. Make it come on after half a second.',
  verb: 'Switch on',
  overlayLabel: 'Voltages',
  pace: 0.35,
  controls: {
    coil: { label: 'Coil', symbol: 'L', unit: 'H', min: 0.1, max: 6, step: 0.05, start: 1.5 },
    resistance: { label: 'Resistor', symbol: 'R', unit: 'Ω', min: 3, max: 11.5, step: 0.5, start: 6 },
  },
  goals: [
    { id: 'half', text: 'Light the lamp after exactly 0.50 seconds' },
    { id: 'big', text: 'Do it with a resistor of 8 Ω or more' },
    { id: 'three', text: 'Do it so the current ends up at 3 A' },
  ],
  steps: {
    default: [
      {
        title: 'The coil pushes back',
        text: 'A rising current makes a growing magnetic field, and the coil sits in its own field. The changing flux makes a voltage that fights the change.',
        sheet: ['inductor'],
        math: 'I = 0  "at"  t = 0',
        view: 'coil',
        values: SHOW,
        at: 0.12,
        ask: {
          question: 'The switch has just closed. How big is the current at that very first instant?',
          choices: ['Zero', 'V/R straight away', 'More than V/R'],
          right: 0,
          because: 'A sudden jump would be an infinitely fast change, and the coil would have to answer with an infinite voltage.',
        },
      },
      {
        title: 'Go once around the loop',
        text: 'The battery’s 12 V is shared between the resistor and the coil. At first the coil takes all of it. As the current grows, the resistor takes more.',
        sheet: ['ohm'],
        math: 'V - IR - L {dI}/{dt} = 0',
        view: 'circuit',
        values: SHOW,
        at: 0.35,
        scrub: 'Move the clock',
      },
      {
        title: 'Solve for the current',
        text: 'Separate the variables and integrate from zero current. It climbs quickly, then levels off at *V*/*R*, as if the coil were plain wire.',
        math: ['∫ {dI}/{V - IR} = ∫ {dt}/L', 'I = V/R (1 - e^{-{Rt}/L})'],
        view: 'graph',
        values: SHOW,
        at: 1,
      },
      {
        title: 'The clock is L over R',
        text: 'A bigger coil is more stubborn. A bigger resistor means there’s less current to build up, so it gets there sooner. Henries over ohms comes out in seconds.',
        sheet: ['coilTime'],
        math: 'I(τ) = 0.63 V/R',
        view: 'graph',
        values: { coil: 4.95, resistance: 4 },
        at: 'lit',
      },
      {
        title: 'Energy in the field',
        text: 'The work done against the coil isn’t lost. It’s stored in the magnetic field, and it all comes back out if the current stops.',
        sheet: ['coilEnergy'],
        math: 'U = ∫ LI dI = 1/2 LI^2',
        view: 'coil',
        values: SHOW,
        at: 1,
      },
    ],
  },
  plan({ coil, resistance }) {
    const lit = lightsAt(coil, resistance);
    const time = Math.min(2, Math.max(0.35, lit * 1.7));
    return {
      time,
      marks: { lit },
      at: (t) => ({ t, amps: current(coil, resistance, t), lit: t >= lit - 1e-9 && t > 0, moved: t - (coil / resistance) * (1 - Math.exp((-t * resistance) / coil)) }),
      sounds: [{ at: 0, play: 'click' }, { at: lit, play: 'ping' }],
      result: {
        headline: `The lamp came on after ${lit.toFixed(2)} s`,
        met: met({ half: near(lit, 0.5, 0.005), big: near(lit, 0.5, 0.005) && resistance >= 8, three: near(lit, 0.5, 0.005) && near(SUPPLY / resistance, 3, 0.001) }),
      },
    };
  },
  rig(stage) {
    table(stage, -4.2, 7.6, { light: -3.85, height: 3.3 });
    const copper = metal(COPPER);
    const wires = LOOP.slice(1).map((to, i) => {
      const link = new Link(0.035, copper);
      link.set(LOOP[i]!, to);
      return link.mesh;
    });
    const corners = LOOP.slice(1).map(({ x, y }) => prop(new THREE.SphereGeometry(0.05, 20, 14), copper, x, y));
    const volts = new Tag(0.3, { ink: CHALK, plate: '' }).at(-3.1, 1.45, 0.3);
    volts.text = `${SUPPLY} V`;
    const windings = [8, 12, 16].map((turns) => {
      const spring = new Coil(0.36, turns, copper, 0.045);
      spring.set(v(COIL.x - COIL.half, COIL.y), v(COIL.x + COIL.half, COIL.y));
      return spring.mesh;
    });
    const core = prop(new THREE.CylinderGeometry(0.24, 0.24, 2.3, 48).rotateZ(Math.PI / 2), paint('#4b4870', 0.5), COIL.x, COIL.y);
    const henries = new Tag(0.3, { wide: 4 }).at(COIL.x, COIL.y - 0.66, 0.2);
    const resistor = turned([[0, -0.55], [0.14, -0.53], [0.17, -0.4], [0.13, -0.3], [0.13, 0.3], [0.17, 0.4], [0.14, 0.53], [0, 0.55]], paint('#ead9b8', 0.5));
    resistor.position.set(1.5, 2.05, 0);
    const bands = [-0.24, -0.08, 0.08, 0.4].map((y, i) => prop(new THREE.CylinderGeometry(i === 3 ? 0.176 : 0.136, i === 3 ? 0.176 : 0.136, 0.07, 40), paint(['#8a4b20', INK, '#f2b319', BRASS][i]!), 1.5, 2.05 + y));
    const ohms = new Tag(0.3, { wide: 4 }).at(0.85, 2.05, 0.2);
    const warm = new THREE.MeshPhysicalMaterial({ color: '#fff6dd', emissive: '#ffb52e', emissiveIntensity: 0, roughness: 0.1, clearcoat: 1 });
    const halo = new THREE.Mesh(new THREE.CircleGeometry(0.75, 48), flat('#ffd36b', 0.01));
    halo.position.set(COIL.x, 1.4, -0.4);
    // The coil's own field. The lines fade in as the current builds.
    const glow = flat('#1fd3ff', 0.01);
    const field = [0.62, 0.95].map((tall, n) => {
      const line = new Trace(0.022, glow);
      line.draw(Array.from({ length: 61 }, (_, i) => { const a = (i / 60) * Math.PI * 2; return v(COIL.x + (1.35 + n * 0.3) * Math.cos(a), COIL.y + tall * Math.sin(a), -0.1); }));
      return line.mesh;
    });
    const flow = new Beads(48, 0.05, flat(COBALT));
    const board = new Board({ at: [4.95, 2.5], size: [4.4, 3.2], x: { from: 0, to: 2, label: 'time (s)', every: 0.5 }, y: { from: 0, to: 4.4, label: 'current (A)', every: 1 } });
    stage.props.add(
      ...wires, ...corners, prop(new THREE.CylinderGeometry(0.28, 0.28, 0.9, 48), paint(INK), -3.1, 1.45), prop(new THREE.CylinderGeometry(0.285, 0.285, 0.28, 48), metal(BRASS), -3.1, 2.03), volts.mesh, ...windings, core, henries.mesh, resistor, ...bands, ohms.mesh,
      prop(new THREE.SphereGeometry(0.3, 40, 28), warm, COIL.x, 1.4), prop(new THREE.CylinderGeometry(0.16, 0.19, 0.4, 36), metal(BRASS), COIL.x, 1.02), block(0.7, 0.34, 0.6, paint(INK), COIL.x, 0.72), halo, ...field, flow.mesh, board.group,
      ...[-3.1, 1.5].map((x) => post(x, 0, 0, 0.75, 0.045, paint(INK))), post(COIL.x, 0, 0, 0.6, 0.06, paint(INK)),
    );
    const shares = (amps: number, resistance: number) => {
      const onR = (amps * resistance) / SUPPLY;
      return [
        ...(onR < 0.97 ? [arrow('voltage', COIL.x + 0.9, COIL.y + 0.55, -1.7 * (1 - onR), 0, 'V_L')] : []),
        ...(onR > 0.04 ? [arrow('voltage', 1.95, 2.05 - 0.6 * onR, 0, 1.2 * onR, 'V_R')] : []),
      ];
    };
    const all = { left: -4, right: 7.35, bottom: -0.65, top: 4.45 };
    return {
      bounds: all,
      draw({ t, amps, lit, moved }, { coil, resistance }) {
        windings.forEach((one, i) => (one.visible = i === (coil < 2 ? 0 : coil < 4 ? 1 : 2)));
        henries.text = `${coil.toFixed(2)} H`;
        ohms.text = `${resistance} Ω`;
        warm.emissiveIntensity = lit ? 1.3 : 0;
        (halo.material as THREE.MeshBasicMaterial).opacity = lit ? 0.5 : 0.01;
        glow.opacity = Math.max(0.01, Math.min(0.9, (amps / 4) * (0.5 + coil / 12)));
        for (let i = 0; i < 48; i++) {
          const { x, y } = along(LOOP, (i / 48) * 14.3 + moved * (SUPPLY / resistance) * 2.4);
          const hidden = (x < -3 && y > 0.95 && y < 2.2) || (y > 3.2 && Math.abs(x - COIL.x) < COIL.half + 0.15) || (y < 0.8 && Math.abs(x - COIL.x) < 0.4);
          flow.put(i, x, y, 0.06, hidden ? 0 : 1);
        }
        board.draw((plot) => {
          plot.curve([[0, NEEDS], [2, NEEDS]], TOMATO, { dash: true, width: 7 });
          plot.text('lamp', 1.8, NEEDS + 0.28, TOMATO);
          plot.curve([[0, SUPPLY / resistance], [2, SUPPLY / resistance]], '#a4a5bd', { width: 5 });
          if (t > 0) plot.curve(sample((s) => current(coil, resistance, s), 0, Math.min(2, t)), COBALT);
          if (t > 0) plot.dot(Math.min(2, t), amps);
        });
      },
      readouts: ({ amps }, { resistance }) => [
        { label: 'Current', value: `${amps.toFixed(2)} A`, amount: amps / 4 },
        { label: 'On the coil', value: `${(SUPPLY - amps * resistance).toFixed(1)} V`, amount: 1 - (amps * resistance) / SUPPLY },
      ],
      forces: ({ amps }, { resistance }) => shares(amps, resistance),
      views: {
        coil: ({ amps }, { resistance }) => ({ focus: around(COIL.x, COIL.y - 0.1, 2.5, 1.7), forces: shares(amps, resistance).slice(0, 1).concat(amps > 0.05 ? [arrow('current', COIL.x - 2, COIL.y, 0.25 + amps * 0.15, 0, 'I')] : []) }),
        circuit: ({ amps }, { resistance }) => ({ focus: { left: -3.8, right: 2.6, bottom: 0, top: 4.3, center: true }, forces: shares(amps, resistance) }),
        graph: () => ({ focus: board.frame, forces: [] }),
      },
    };
  },
});
