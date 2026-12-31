import * as THREE from 'three';
import { G } from '../physics/constants.ts';
import { FieldBoard } from '../stage/field.ts';
import { along, Beads, block, COBALT, COPPER, disc, flat, Link, painted, table, Tag, TOMATO, v } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, post } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

/** Length of rod in the field, and how far it can move either way. In metres. */
const LENGTH = 0.2;
const ROOM = 0.09;
const SCALE = 15;
const [LEFT, RIGHT, LEVEL] = [-0.85, 2.85, 2.35];
const SHOW = { current: 10, field: 0.2, mass: 40 };

/** The push on a wire that runs square to the field, in newtons. */
export const lift = (field: number, current: number) => field * current * LENGTH;
const weight = (mass: number) => (mass / 1000) * G;

export default defineLevel({
  id: 'float-the-wire',
  title: 'Float the wire',
  brief: 'A 20 cm copper rod can slide up and down two rails, with a magnet behind it. Pass a current through it and make it hang in the air.',
  verb: 'Let go',
  overlayLabel: 'Force arrows',
  every: 0.01,
  pace: 0.3,
  controls: {
    current: { label: 'Current', symbol: 'I', unit: 'A', min: 0, max: 20, step: 0.5, start: 5 },
    field: { label: 'Field', symbol: 'B', unit: 'T', min: 0.05, max: 0.5, step: 0.01, start: 0.2 },
    mass: { label: 'Rod', symbol: 'm', unit: 'g', min: 10, max: 60, step: 1, start: 30 },
  },
  goals: [
    { id: 'float', text: 'Make the rod float' },
    { id: 'heavy', text: 'Float a rod of 50 g or more' },
    { id: 'thrifty', text: 'Float one with 5 A or less' },
  ],
  steps: {
    default: [
      {
        title: 'The field pushes on the current',
        text: 'Current is moving charge, and a magnetic field pushes moving charge sideways. The push is square to the current and to the field.',
        sheet: ['magnetForce'],
        view: 'rod',
        values: SHOW,
        at: 0,
        ask: {
          question: 'Current runs to the right. The crosses mean the field points away from you. Which way is the rod pushed?',
          choices: ['Up', 'Down', 'Away from you'],
          right: 0,
          because: 'Point your right hand’s fingers along the current and curl them away from you, into the field. Your thumb points up.',
        },
      },
      {
        title: 'How hard it pushes',
        text: 'More current means more moving charge. A longer rod has more of it in the field. Each one adds to the push.',
        sheet: ['wireForce'],
        math: 'F = BIL sin 90° = BIL',
        view: 'rod',
        values: { current: 20, field: 0.2, mass: 40 },
        at: 0.2,
      },
      {
        title: 'Floating is a tie',
        text: 'Gravity pulls down with *mg* and never changes. Match it exactly and the forces cancel, so the rod stays where it is.',
        math: 'BIL = mg',
        view: 'rod',
        values: { current: 14, field: 0.14, mass: 40 },
        at: 0.5,
      },
      {
        title: 'A little off, and it runs away',
        text: 'This rod is only 2 g too heavy, so the net force is small, but nothing stops it. It keeps speeding up until it hits the pad.',
        math: 'a = {BIL - mg}/m',
        view: 'whole',
        values: { current: 14, field: 0.14, mass: 42 },
        at: 0.8,
        scrub: 'Move the rod',
      },
      {
        title: 'Trade field for current',
        text: 'Only the product counts. A field three times as strong floats the same rod with a third of the current. Motors use strong magnets for the same reason.',
        math: 'I = {mg}/{BL}',
        view: 'whole',
        values: { current: 5, field: 0.49, mass: 50 },
        at: 0.5,
      },
    ],
  },
  plan({ current, field, mass }) {
    const [up, down] = [lift(field, current), weight(mass)];
    const floats = near(up / down, 1, 0.02);
    const a = floats ? 0 : (up - down) / (mass / 1000);
    const time = floats ? 0.75 : Math.min(1.2, Math.sqrt((2 * ROOM) / Math.abs(a)));
    return {
      time,
      at: (t) => ({ t, y: floats ? 0 : Math.max(-ROOM, Math.min(ROOM, 0.5 * a * t * t)) }),
      sounds: [{ at: 0, play: 'hum', pitch: 90, loud: Math.min(1, current / 14), last: time }, ...(floats ? [] : [{ at: time, play: 'thud' as const, loud: 0.6 }])],
      result: {
        headline: floats ? 'It floats' : up > down ? `Shot up, pushed ${(up - down).toFixed(2)} N too hard` : `Dropped, ${(down - up).toFixed(2)} N short`,
        met: met({ float: floats, heavy: floats && mass >= 50, thrifty: floats && current <= 5 }),
      },
    };
  },
  rig(stage) {
    table(stage, -4, 4.5, { light: -3.4, height: 4 });
    const board = new FieldBoard(5, 3.7, 1, LEVEL, -0.55);
    const brass = metal(BRASS);
    const copper = metal(COPPER);
    const rod = painted([[new THREE.CylinderGeometry(1, 1, RIGHT - LEFT + 0.5, 40).rotateZ(Math.PI / 2), COPPER], ...[LEFT, RIGHT].map((x): [THREE.BufferGeometry, string] => [new THREE.CylinderGeometry(1.35, 1.35, 0.16, 40).rotateZ(Math.PI / 2).translate(x - (LEFT + RIGHT) / 2, 0, 0), BRASS])]);
    const grams = new Tag(0.32, { wide: 3 });
    const amps = new Tag(0.32, { wide: 3, plate: '', ink: CHALK }).at(-3, 0.5, 0.42);
    const wires = [[v(-2.4, 0.3), v(LEFT, 0.3)], [v(-2.4, 0.12), v(RIGHT, 0.12)], [v(RIGHT, 0.12), v(RIGHT, 0.4)]].map(([a, b]) => {
      const link = new Link(0.04, copper);
      link.set(a!, b!);
      return link.mesh;
    });
    const flow = new Beads(60, 0.055, flat(COBALT));
    stage.props.add(
      board.group, rod, grams.mesh, amps.mesh, flow.mesh, ...wires,
      ...[LEFT, RIGHT].flatMap((x) => [
        post(x, 0, 0.1, 4.25, 0.045, brass),
        ...[LEVEL - ROOM * SCALE - 0.2, LEVEL + ROOM * SCALE + 0.2].map((y) => disc(0.17, 0.1, paint(TOMATO, 0.7), x, y)),
      ]),
      ...[-1.2, 3.2].map((x) => block(0.12, 0.6, 0.6, paint(INK), x, 0.25, -0.55)),
      block(1.25, 0.8, 0.8, paint(INK), -3, 0.42), block(0.2, 0.12, 0.2, brass, -3.3, 0.87), block(0.2, 0.12, 0.2, brass, -2.7, 0.87),
    );
    const height = (y: number) => LEVEL + y * SCALE;
    const middle = (LEFT + RIGHT) / 2;
    const pushes = (y: number, { current, field, mass }: typeof SHOW) => {
      const long = (force: number) => 0.12 + force * 1.7;
      return [
        arrow('gravity', middle, height(y), 0, -long(weight(mass))),
        ...(current ? [arrow('wire', middle, height(y), 0, long(lift(field, current)), 'BIL'), arrow('current', LEFT + 0.35, height(y), 0.3 + current * 0.03, 0, 'I')] : []),
      ];
    };
    const all = { left: -3.85, right: 4.35, bottom: -0.65, top: 4.45 };
    return {
      bounds: all,
      trail: [rod],
      draw({ y, t }, { current, field, mass }) {
        board.show(field / 0.5);
        rod.position.set(middle, height(y), 0);
        const thick = 0.05 + mass * 0.0014;
        rod.scale.set(1, thick, thick);
        grams.text = `${mass} g`;
        grams.at(RIGHT + 0.95, height(y), 0.1);
        amps.text = `${current} A`;
        const path = [v(-2.4, 0.3), v(LEFT, 0.3), v(LEFT, height(y)), v(RIGHT, height(y)), v(RIGHT, 0.12), v(-2.4, 0.12)];
        const count = Math.round(current * 3);
        for (let i = 0; i < 60; i++) {
          const at = along(path, (i / Math.max(1, count)) * 12 + t * 2.2);
          flow.put(i, at.x, at.y, 0.17, i < count ? 1 : 0);
        }
      },
      readouts: (_, { current, field, mass }) => [
        { label: 'Push', value: `${lift(field, current).toFixed(2)} N`, amount: lift(field, current) },
        { label: 'Weight', value: `${weight(mass).toFixed(2)} N`, amount: weight(mass) },
      ],
      forces: ({ y }, values) => pushes(y, values),
      views: {
        rod: ({ y }, values) => ({ focus: around(middle, height(y), 3), forces: pushes(y, values) }),
        whole: ({ y }, values) => ({ focus: { left: -2, right: 4, bottom: 0.2, top: 4.4, center: true }, forces: pushes(y, values) }),
      },
    };
  },
});
