import * as THREE from 'three';
import { along, Beads, block, Board, clear, COBALT, COPPER, Dial, flat, Link, sample, table, Tag, TOMATO, v } from '../stage/parts.ts';
import { BRASS, INK, metal, paint, post, prop, turned } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

const SUPPLY = 9;
/** The lamp's sensor trips at 63% of the supply, which is where a capacitor is after one time constant. */
const TRIP = 1 - Math.exp(-1);
const LONGEST = 9;
const SHOW = { resistance: 100, capacitance: 20 };

/** Seconds, from kilohms and microfarads. */
export const timeConstant = (resistance: number, capacitance: number) => (resistance * capacitance) / 1000;

const LOOP = [v(-2.5, 0.75), v(-2.5, 3.1), v(1.5, 3.1), v(1.5, 0.75), v(-2.5, 0.75)];

export default defineLevel({
  id: 'time-it',
  title: 'Time it',
  brief: 'When the capacitor reaches 63% of the battery’s voltage, the lamp comes on. Make it come on right on time.',
  verb: 'Switch on',
  overlayLabel: 'Current arrow',
  controls: {
    resistance: { label: 'Resistor', symbol: 'R', unit: 'kΩ', min: 10, max: 200, step: 5, start: 50 },
    capacitance: { label: 'Capacitor', symbol: 'C', unit: 'µF', min: 10, max: 100, step: 5, start: 20 },
  },
  goals: [
    { id: 'two', text: 'Light the lamp after exactly 2 seconds' },
    { id: 'big', text: 'Do it with the largest capacitor' },
    { id: 'four', text: 'Light it after exactly 4 seconds' },
  ],
  steps: {
    default: [
      {
        title: 'An empty capacitor doesn’t push back',
        text: 'At the first instant there’s no charge on the plates, so there’s no voltage across them. The resistor gets the whole 9 V, and the current is at its largest.',
        sheet: ['ohm'],
        math: 'i_0 = V/R',
        view: 'circuit',
        values: SHOW,
        at: 0.01,
        ask: {
          question: 'The switch has been closed for a very long time. How much current flows?',
          choices: ['The same as at the start', 'None', 'More than at the start'],
          right: 1,
          because: 'The capacitor has filled up to the battery’s voltage. Nothing is left to push charge through the resistor.',
        },
      },
      {
        title: 'Filling up slows itself down',
        text: 'As charge builds up, the capacitor pushes back harder and the current drops. Slide the clock and watch the arrow shrink.',
        sheet: ['current', 'capacitance'],
        math: 'V = R {dq}/{dt} + q/C',
        view: 'plates',
        values: SHOW,
        at: 0.2,
        scrub: 'Move the clock',
      },
      {
        title: 'Solving it',
        text: 'Separate the variables and integrate from an empty capacitor. The voltage climbs toward the battery’s but never quite gets there.',
        math: ['∫ {dq}/{CV - q} = ∫ {dt}/{RC}', 'v_C = V(1 - e^{-t/{RC}})'],
        view: 'graph',
        values: SHOW,
        at: 1,
      },
      {
        title: 'One number sets the clock',
        text: 'When *t* equals *RC*, the voltage is at 1 − 1/*e*, or 63%. Ohms times farads really does come out in seconds: 100 kΩ times 20 µF is 2 s.',
        sheet: ['chargingTime'],
        math: 'v_C(RC) = V(1 - 1/e) = 0.63V',
        view: 'graph',
        values: SHOW,
        at: 'lit',
      },
      {
        title: 'Swap one for the other',
        text: 'Five times the capacitance with a fifth of the resistance fills in the same time. It ends up holding five times the charge, though.',
        math: '(5C)(0.2R) = RC',
        view: 'circuit',
        values: { resistance: 20, capacitance: 100 },
        at: 0.4,
        scrub: 'Move the clock',
      },
    ],
  },
  plan({ resistance, capacitance }) {
    const tau = timeConstant(resistance, capacitance);
    const lights = tau <= LONGEST;
    const time = lights ? tau * 1.12 + 0.5 : LONGEST;
    return {
      time,
      marks: { lit: Math.min(tau, time) },
      at: (t) => ({ t, full: 1 - Math.exp(-t / tau), lit: t >= tau - 1e-9, tau, moved: tau * (1 - Math.exp(-t / tau)) }),
      sounds: [{ at: 0, play: 'click' }, ...(lights ? [{ at: Math.min(tau, time), play: 'ping' as const }] : [])],
      result: {
        headline: lights ? `The lamp came on after ${tau.toFixed(2)} s` : `Still dark after ${LONGEST} seconds`,
        met: met({ two: near(tau, 2, 0.02), big: near(tau, 2, 0.02) && capacitance === 100, four: near(tau, 4, 0.04) }),
      },
    };
  },
  rig(stage) {
    table(stage, -3.7, 8.3, { light: -3.2, height: 3.9 });
    const copper = metal(COPPER);
    const wires = LOOP.slice(1).map((to, i) => {
      const wire = new Link(0.035, copper);
      wire.set(LOOP[i]!, to);
      return wire.mesh;
    });
    const corners = LOOP.slice(1).map(({ x, y }) => prop(new THREE.SphereGeometry(0.05, 20, 14), copper, x, y));
    const cell = [prop(new THREE.CylinderGeometry(0.28, 0.28, 0.9, 48), paint(INK), -2.5, 1.5), prop(new THREE.CylinderGeometry(0.285, 0.285, 0.28, 48), metal(BRASS), -2.5, 2.08)];
    const volts = new Tag(0.3, { ink: '#ffffff', plate: '' }).at(-2.5, 1.5, 0.3);
    volts.text = `${SUPPLY} V`;
    // A resistor with painted bands, as sold.
    const resistor = turned([[0, -0.55], [0.14, -0.53], [0.17, -0.4], [0.13, -0.3], [0.13, 0.3], [0.17, 0.4], [0.14, 0.53], [0, 0.55]], paint('#ead9b8', 0.5));
    resistor.rotation.z = Math.PI / 2;
    resistor.position.set(-0.5, 3.1, 0);
    const bands = [-0.24, -0.08, 0.08, 0.4].map((x, i) => prop(new THREE.CylinderGeometry(i === 3 ? 0.176 : 0.136, i === 3 ? 0.176 : 0.136, 0.07, 40).rotateZ(Math.PI / 2), paint(['#8a4b20', INK, '#f2b319', BRASS][i]!), -0.5 + x, 3.1));
    const ohms = new Tag(0.3, { wide: 4 }).at(-0.5, 3.52, 0.1);
    const plates = [block(1, 0.09, 0.8, metal('#c9cedb'), 1.5, 2.18), block(1, 0.09, 0.8, metal('#c9cedb'), 1.5, 1.72)];
    const gap = clear(block(0.92, 0.36, 0.72, paint('#ffffff'), 1.5, 1.95));
    const farads = new Tag(0.3, { wide: 4 }).at(1.5, 1.32, 0.45);
    const plus = new Beads(30, 0.045, paint(TOMATO));
    const minus = new Beads(30, 0.045, paint(COBALT));
    const flow = new Beads(26, 0.05, flat(COBALT));
    const warm = new THREE.MeshPhysicalMaterial({ color: '#fff6dd', emissive: '#ffb52e', emissiveIntensity: 0, roughness: 0.1, clearcoat: 1 });
    const lamp = [prop(new THREE.SphereGeometry(0.3, 40, 28), warm, 3, 1.35), prop(new THREE.CylinderGeometry(0.17, 0.2, 0.5, 36), metal(BRASS), 3, 0.92), block(0.8, 0.68, 0.7, paint(INK), 3, 0.34)];
    const halo = new THREE.Mesh(new THREE.CircleGeometry(0.8, 48), flat('#ffd36b', 0));
    halo.position.set(3, 1.35, -0.5);
    const lead = new Link(0.025, copper);
    lead.set(v(1.5, 2.45), v(2.9, 0.75));
    const dial = new Dial(0.5, [[0, '0'], [0.25, '2'], [0.5, '4'], [0.75, '6']], { title: 's' }).at(3, 3.3, -0.3);
    const board = new Board({ at: [6.05, 2.5], size: [3.9, 3], x: { from: 0, to: 8, label: 'time (s)', every: 2 }, y: { from: 0, to: 10, label: 'volts', every: 3 } });
    stage.props.add(
      ...wires, ...corners, ...cell, volts.mesh, resistor, ...bands, ohms.mesh, ...plates, gap, farads.mesh, plus.mesh, minus.mesh, flow.mesh, ...lamp, halo, lead.mesh, dial.group, board.group,
      post(3, -0.35, 0.6, 2.85, 0.04, metal(BRASS)), ...[-2.5, 1.5].map((x) => post(x, 0, 0, 0.75, 0.045, paint(INK))),
    );
    const current = (full: number) => (full < 0.985 ? [arrow('current', -2.1, 3.1, 1.25 * (1 - full) + 0.02, 0, 'i')] : []);
    const all = { left: -3.5, right: 8.1, bottom: -0.7, top: 4.4 };
    return {
      bounds: all,
      draw({ t, full, lit, tau, moved }, { resistance, capacitance }) {
        ohms.text = `${resistance} kΩ`;
        farads.text = `${capacitance} µF`;
        const reach = 0.65 + capacitance / 160;
        for (const plate of plates) plate.scale.x = reach;
        gap.scale.x = reach;
        warm.emissiveIntensity = lit ? 1.3 : 0;
        (halo.material as THREE.MeshBasicMaterial).opacity = lit ? 0.45 : 0;
        dial.set(t / 8);
        const count = Math.round(30 * full * Math.sqrt(capacitance / 100));
        for (let i = 0; i < 30; i++) {
          const x = 1.5 + (((i * 0.618) % 1) - 0.5) * 0.9 * reach;
          const z = 0.32 - (i % 3) * 0.3;
          plus.put(i, x, 2.25, z, i < count ? 1 : 0);
          minus.put(i, x, 1.65, z, i < count ? 1 : 0);
        }
        // Moving charge follows the wire but never crosses the gap in the capacitor.
        for (let i = 0; i < 26; i++) {
          const { x, y } = along(LOOP, (i / 26) * 12.7 + (moved * 3.2) / tau ** 0.5);
          const between = x > 1.4 && y > 1.6 && y < 2.3;
          const inside = x < -2.4 && y > 1 && y < 2.3;
          flow.put(i, x, y, 0.05, between || inside ? 0 : 1);
        }
        board.draw((plot) => {
          plot.curve([[0, SUPPLY], [8, SUPPLY]], '#a4a5bd', { width: 5 });
          plot.curve([[0, SUPPLY * TRIP], [8, SUPPLY * TRIP]], TOMATO, { dash: true, width: 7 });
          plot.text('lamp', 7.1, SUPPLY * TRIP + 0.62, TOMATO);
          if (t > 0) plot.curve(sample((s) => SUPPLY * (1 - Math.exp(-s / tau)), 0, Math.min(8, t)), COBALT);
          if (t > 0 && t <= 8) plot.dot(t, SUPPLY * full);
        });
      },
      readouts: ({ full }, { resistance }) => [
        { label: 'On the capacitor', value: `${(SUPPLY * full).toFixed(1)} V`, amount: full },
        { label: 'Current', value: `${((SUPPLY * (1 - full) * 1000) / resistance).toFixed(0)} µA`, amount: (1 - full) * (10 / resistance) },
      ],
      forces: ({ full }) => current(full),
      views: {
        circuit: ({ full }) => ({ focus: { left: -3.3, right: 3.7, bottom: 0, top: 4, center: true }, forces: current(full) }),
        plates: ({ full }) => ({ focus: around(0.6, 2.4, 2.8), forces: full < 0.985 ? [arrow('current', 0.35, 3.1, 1.1 * (1 - full) + 0.02, 0, 'i')] : [] }),
        graph: () => ({ focus: board.frame, forces: [] }),
      },
    };
  },
});
