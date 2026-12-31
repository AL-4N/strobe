import * as THREE from 'three';
import { block, COBALT, painted, table, Tag, TOMATO } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, post, prop, sweep } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near, record } from './kit.ts';

/** The bead has a mass of 1 gram. The rail is one metre long. */
const MASS = 0.001;
const MIDDLE = 300;
const SCALE = 6.6;
const HIGH = 0.0028;
const BASE = 0.45;
const RADIUS = 0.15;
const SHOW = { start: 900, gate: 0, charge: 2 };

/** Voltage along the rail: straight from the start to the middle ring, then straight on to the gate. */
export const voltage = (x: number, start: number, gate: number) => (x < 0.5 ? start + (MIDDLE - start) * (x / 0.5) : MIDDLE + (gate - MIDDLE) * ((x - 0.5) / 0.5));
/** Speed in m/s after moving through a voltage drop, with the charge in microcoulombs. */
export const speedAfter = (charge: number, drop: number) => Math.sqrt(Math.max(0, (2 * charge * 1e-6 * drop) / MASS));

export default defineLevel({
  id: 'downhill',
  title: 'Downhill',
  brief: 'The height of the rail shows voltage, not real height. Set both ends and get the bead from rest to the gate.',
  verb: 'Let go',
  overlayLabel: 'Force arrows',
  every: 0.06,
  pace: 0.4,
  controls: {
    start: { label: 'Start', symbol: 'V₁', unit: 'V', min: 0, max: 1000, step: 50, start: 200 },
    gate: { label: 'Gate', symbol: 'V₂', unit: 'V', min: 0, max: 1000, step: 50, start: 100 },
    charge: { label: 'Charge', symbol: 'q', unit: 'µC', min: -4, max: 4, step: 0.5, start: 2 },
  },
  goals: [
    { id: 'plus', text: 'Get a positive bead to the gate' },
    { id: 'two', text: 'Have it cross the gate at 2 m/s' },
    { id: 'minus', text: 'Get a negative bead to the gate' },
  ],
  steps: {
    default: [
      {
        title: 'Voltage is like height',
        text: 'The rail is level in real life. Its drawn height is the voltage at each spot. The field points down the slope, and a steeper slope is a stronger field.',
        sheet: ['voltageSlope'],
        math: 'E_x = -{ΔV}/{Δx}',
        view: 'whole',
        values: SHOW,
        at: 0,
        ask: {
          question: 'You put a negative bead on this slope and let go. Which way does it go?',
          choices: ['Down the slope', 'Up the slope', 'Nowhere'],
          right: 1,
          because: 'The force is charge times field. A negative charge flips it, so the bead heads for higher voltage.',
        },
      },
      {
        title: 'The push on the bead',
        text: 'The slope is straight, so the field and the force are steady along each half. Gravity and the rail’s push cancel, since the real rail is level.',
        sheet: ['field'],
        math: 'F = qE',
        view: 'bead',
        values: SHOW,
        at: 0.3,
        scrub: 'Move the bead',
      },
      {
        title: 'Voltage drop becomes speed',
        text: 'Each coulomb gives up one joule for every volt it drops. Only the two ends matter, not the slope in between.',
        sheet: ['chargeEnergy'],
        math: '1/2 mv^2 = q(V_1 - V_2)',
        view: 'gate',
        values: { start: 1000, gate: 0, charge: 2 },
        at: 1,
      },
      {
        title: 'Uphill for a negative charge',
        text: 'A negative bead loses energy by going to higher voltage. For it, this whole picture is upside down, and up is the easy way.',
        sheet: ['chargeEnergy'],
        math: 'q < 0,  ΔV > 0  "so"  ΔU < 0',
        view: 'whole',
        values: { start: 0, gate: 800, charge: -2 },
        at: 0.75,
        scrub: 'Move the bead',
      },
      {
        title: 'The ring in the middle',
        text: 'The middle ring is stuck at 300 V. A positive bead that starts below that sees a hill in front of it, and it can’t start climbing from rest.',
        math: 'ΔU = q(300 - V_1) > 0',
        view: 'bead',
        values: { start: 200, gate: 0, charge: 2 },
        at: 0,
      },
    ],
  },
  plan({ start, gate, charge }) {
    const push = charge * (start - MIDDLE);
    const goes = push > 1e-9;
    // From rest it can go no farther than where the voltage is back to its starting value.
    const makes = goes && charge * (start - gate) >= -1e-9;
    const slide = record(
      { x: 0, v: 0 },
      (bead, dt) => {
        if (!goes) return false;
        const slope = bead.x < 0.5 ? (MIDDLE - start) / 0.5 : (gate - MIDDLE) / 0.5;
        bead.v += ((-charge * 1e-6 * slope) / MASS) * dt;
        bead.x += bead.v * dt;
        const exact = speedAfter(charge, start - voltage(bead.x, start, gate));
        if (exact > 0.05) bead.v = Math.sign(bead.v) * exact;
        return makes ? bead.x < 1 : bead.x > 0 && bead.v > -0.02;
      },
      4,
    );
    const speed = speedAfter(charge, start - gate);
    return {
      time: goes ? slide.time + (makes ? 0.1 : 0) : 0.35,
      at: (t) => {
        const { x, v } = slide.at(Math.min(t, slide.time));
        // Past the gate there's no more field, so it just coasts.
        return t > slide.time && makes ? { x: 1 + speed * (t - slide.time), v: speed } : { x, v };
      },
      sounds: goes ? [{ at: 0, play: 'scrape', loud: 0.4, last: slide.time }, ...(makes ? [{ at: slide.time, play: 'ping' as const }] : [])] : [{ at: 0, play: 'click' }],
      result: {
        headline: makes ? `Through the gate at ${speed.toFixed(2)} m/s` : goes ? 'It ran out of push before the gate' : charge === 0 ? 'No charge, so no push' : start === MIDDLE ? 'No slope at the start, so no push' : 'It’s pushed the wrong way, back against the stop',
        met: met({ plus: makes && charge > 0, two: makes && charge > 0 && near(speed, 2, 0.05), minus: makes && charge < 0 }),
      },
    };
  },
  rig(stage) {
    table(stage, -1.3, 8.4, { light: 7.9, height: 3.6 });
    const sign = (x: number): [THREE.BufferGeometry, string] => [new THREE.BoxGeometry(0.13, 0.034, 0.03).translate(x, 0, RADIUS - 0.005), CHALK];
    const beads = [
      painted([[new THREE.SphereGeometry(RADIUS, 40, 28), TOMATO], sign(0), [new THREE.BoxGeometry(0.034, 0.13, 0.03).translate(0, 0, RADIUS - 0.005), CHALK]]),
      painted([[new THREE.SphereGeometry(RADIUS, 40, 28), COBALT], sign(0)]),
      painted([[new THREE.SphereGeometry(RADIUS, 40, 28), '#a9adbd']]),
    ];
    const enamel = paint(CHALK);
    enamel.side = THREE.DoubleSide;
    const side = paint('#ffd76a', 0.5);
    side.side = THREE.DoubleSide;
    let shape: THREE.Mesh[] = [];
    let shaped = '';
    const tags = [new Tag(0.3), new Tag(0.3), new Tag(0.3)];
    const poles = [0, 0.5, 1].map((x) => {
      const pole = block(0.09, 1, 0.09, paint(INK), x * SCALE, 0, -0.5);
      const ring = prop(new THREE.TorusGeometry(0.34, 0.035, 14, 56).rotateY(Math.PI / 2), metal(BRASS), x * SCALE);
      return { x, pole, ring };
    });
    stage.props.add(...beads, ...tags.map((one) => one.mesh), ...poles.flatMap(({ pole, ring }) => [pole, ring]), block(0.12, 0.5, 0.6, paint(TOMATO, 0.9), -0.32, 0.25), post(-0.32, 0, 0, 0.5, 0.03, metal(BRASS)));
    const top = (volts: number) => BASE + volts * HIGH;
    const place = (x: number, { start, gate }: typeof SHOW) => ({ x: x * SCALE, y: top(voltage(Math.min(1, x), start, gate)) + RADIUS });
    const build = (start: number, gate: number) => {
      for (const one of shape) {
        stage.props.remove(one);
        one.geometry.dispose();
      }
      const path = [[-0.05, start], [0, start], [0.5, MIDDLE], [1, gate], [1.16, gate]].map(([x, volts]) => ({ x: x! * SCALE, y: top(volts!), z: 0, heading: 0 }));
      const wall = new THREE.Shape(path.map(({ x, y }) => new THREE.Vector2(x, y - 0.05))).lineTo(path.at(-1)!.x, 0).lineTo(path[0]!.x, 0);
      shape = [sweep(path, [[-0.3, -0.06], [0.3, -0.06], [0.3, 0], [-0.3, 0]], enamel), prop(new THREE.ExtrudeGeometry(wall, { depth: 0.5, bevelEnabled: false }), side, 0, 0, -0.25)];
      stage.props.add(...shape);
    };
    const pushes = (x: number, values: typeof SHOW, level = false) => {
      const spot = place(x, values);
      const slope = x < 0.5 ? (MIDDLE - values.start) / 0.5 : x < 1 ? (values.gate - MIDDLE) / 0.5 : 0;
      const force = -values.charge * slope;
      const long = Math.sign(force) * Math.min(1.5, 0.25 + Math.abs(force) / 3800);
      return [...(level ? [arrow('gravity', spot.x, spot.y, 0, -0.5), arrow('normal', spot.x, spot.y, 0, 0.5)] : []), ...(Math.abs(force) > 1 ? [arrow('electric', spot.x, spot.y, long, 0)] : [])];
    };
    const slopes = ({ start, gate }: typeof SHOW) =>
      [0.25, 0.75].flatMap((x) => {
        const slope = (x < 0.5 ? MIDDLE - start : gate - MIDDLE) / 0.5;
        return Math.abs(slope) > 1 ? [arrow('field', x * SCALE, top(voltage(x, start, gate)) + 0.75, -Math.sign(slope) * Math.min(1.4, 0.3 + Math.abs(slope) / 1300), 0, 'E')] : [];
      });
    const all = { left: -1.1, right: 8.2, bottom: -0.7, top: 4.4 };
    return {
      trail: beads,
      bounds: all,
      draw({ x }, values) {
        const { start, gate, charge } = values;
        const key = `${start},${gate}`;
        if (key !== shaped) {
          shaped = key;
          build(start, gate);
          [start, MIDDLE, gate].forEach((volts, i) => {
            const { x: at, pole, ring } = poles[i]!;
            const y = top(volts);
            pole.scale.y = y + 0.5;
            pole.position.y = (y + 0.5) / 2;
            ring.position.y = y + 0.18;
            tags[i]!.at(at * SCALE, y + 0.76, -0.2).text = `${volts} V`;
          });
        }
        const spot = place(x, values);
        beads.forEach((bead, i) => {
          bead.visible = i === (charge > 0 ? 0 : charge < 0 ? 1 : 2);
          bead.position.set(spot.x, spot.y, 0);
        });
      },
      readouts: ({ x, v }, { start, gate }) => [
        { label: 'Voltage here', value: `${voltage(Math.min(1, x), start, gate).toFixed(0)} V`, amount: voltage(Math.min(1, x), start, gate) / 1000 },
        { label: 'Speed', value: `${Math.abs(v).toFixed(2)} m/s`, amount: Math.abs(v) / 3 },
      ],
      forces: ({ x }, values) => pushes(x, values, true),
      drag: ({ x, y }) => {
        const volts = (y - BASE) / HIGH;
        return x < 1.6 ? { start: volts } : x > 5 ? { gate: volts } : {};
      },
      views: {
        whole: ({ x }, values) => ({ focus: { ...all, bottom: -0.2, center: true }, forces: [...slopes(values), ...pushes(x, values)] }),
        bead: ({ x }, values) => ({ focus: around(x * SCALE + 0.4, place(x, values).y + 0.2, 2.6), forces: pushes(x, values, true) }),
        gate: ({ x, v }, values) => ({ focus: around(SCALE, place(1, values).y + 0.4, 2.8), forces: v > 0.05 ? [arrow('velocity', place(x, values).x, place(x, values).y, v * 0.45, 0)] : [] }),
      },
    };
  },
});
