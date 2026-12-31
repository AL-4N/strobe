import * as THREE from 'three';
import { G, rad } from '../physics/constants.ts';
import { block, Board, cart, COBALT, Link, table, Tag, TOMATO, v } from '../stage/parts.ts';
import { BRASS, INK, metal, paint, prop, wood } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

const LENGTH = 4;
const SLOPE = rad(30);
const HEIGHT = LENGTH * Math.sin(SLOPE);
const RIVAL = { mass: 4, speed: 1 };
const SHOW = { mass: 4, speed: 2 };

export const power = (mass: number, speed: number) => mass * G * Math.sin(SLOPE) * speed;

export default defineLevel({
  id: 'same-hill-less-time',
  title: 'Same hill, less time',
  brief: 'Two motors haul carts up the same hill at a steady speed. The blue one is fixed. You run the red one.',
  verb: 'Start motors',
  overlayLabel: 'Force arrows',
  every: 1,
  controls: {
    mass: { label: 'Red cart’s mass', symbol: 'm', unit: 'kg', min: 1, max: 6, step: 0.5, start: 2 },
    speed: { label: 'Red cart’s speed', symbol: 'v', unit: 'm/s', min: 0.5, max: 4, step: 0.1, start: 1 },
  },
  goals: [
    { id: 'half', text: 'Do the same work as blue in half the time' },
    { id: 'light', text: 'Be twice as powerful with a cart half as heavy' },
    { id: 'lazy', text: 'Do the same work as blue with half the power' },
  ],
  steps: {
    default: [
      {
        title: 'What the motor fights',
        text: 'At a steady speed the forces balance. The rope only has to match the part of gravity that points down the slope.',
        sheet: ['newton'],
        math: 'F = mg sin θ',
        view: 'cart',
        values: SHOW,
        at: 0.2,
        ask: {
          question: 'Red goes twice as fast as blue, both at a steady speed. Is red’s rope pulling harder?',
          choices: ['Yes, twice as hard', 'No, just as hard'],
          right: 1,
          because: 'Steady speed means balanced forces, at any speed. Going faster changes how quickly the work gets done.',
        },
      },
      {
        title: 'The same work',
        text: 'Both carts have the same mass and gain the same height, so both motors do the same work. Speed isn’t in the formula at all.',
        sheet: ['work', 'height'],
        math: 'W = (mg sin θ) d = mgh',
        view: 'hill',
        values: SHOW,
        at: 1,
      },
      {
        title: 'Power is how fast it happens',
        text: 'Each box on the graph is power times time, so its area is the work. Same area, half as wide, twice as tall.',
        sheet: ['power', 'powerNow'],
        math: 'P = {mgh}/t',
        view: 'graph',
        values: SHOW,
        at: 0.5,
        scrub: 'Move the clock',
      },
      {
        title: 'Half the mass, four times the speed',
        text: 'A lighter cart needs less force. To reach twice blue’s power with half the force, it has to go four times as fast.',
        math: 'P = F/2 · 4v = 2Fv',
        view: 'graph',
        values: { mass: 2, speed: 4 },
        at: 1,
      },
    ],
  },
  plan({ mass, speed }) {
    const [mine, theirs] = [LENGTH / speed, LENGTH / RIVAL.speed];
    const [p, q] = [power(mass, speed), power(RIVAL.mass, RIVAL.speed)];
    const same = near(mass, RIVAL.mass, 0.01);
    return {
      time: Math.max(mine, theirs),
      at: (t) => ({ t, red: Math.min(LENGTH, speed * t), blue: Math.min(LENGTH, RIVAL.speed * t) }),
      sounds: [{ at: 0, play: 'hum', pitch: 50 + p / 2, last: mine, loud: 0.8 }, { at: 0, play: 'hum', pitch: 50 + q / 2, last: theirs, loud: 0.6 }],
      result: {
        headline: `${p.toFixed(0)} watts for ${mine.toFixed(1)} s`,
        met: met({ half: same && near(speed, 2 * RIVAL.speed, 0.01), light: near(mass, RIVAL.mass / 2, 0.01) && near(p, 2 * q, 0.5), lazy: same && near(p, q / 2, 0.5) }),
      },
    };
  },
  rig(stage) {
    table(stage, -1.1, 10, { light: 0.1, height: 3.6, depth: 2.4 });
    const wedge = new THREE.Shape().moveTo(0, 0).lineTo(LENGTH * Math.cos(SLOPE) + 0.5, HEIGHT + 0.5 * Math.tan(SLOPE)).lineTo(LENGTH * Math.cos(SLOPE) + 0.5, 0).lineTo(0, 0);
    const hill = prop(new THREE.ExtrudeGeometry(wedge, { depth: 1.7, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 }), wood('#e7bf87', '#a06a35', 0.3), 0, 0, -1.05);
    const lanes = { red: 0.2, blue: -0.65 };
    const carts = { red: cart(TOMATO, 0.6), blue: cart(COBALT, 0.6) };
    const ropes = { red: new Link(0.018, paint(INK, 0.8)), blue: new Link(0.018, paint(INK, 0.8)) };
    const loads = { red: block(0.36, 0.3, 0.32, metal(BRASS)), blue: block(0.36, 0.3, 0.32, metal(BRASS)) };
    const place = (s: number, up: number) => v(s * Math.cos(SLOPE) + 0.35 - up * Math.sin(SLOPE), (s + 0.4) * Math.sin(SLOPE) + up * Math.cos(SLOPE));
    const tags = { red: new Tag(0.22), blue: new Tag(0.22) };
    const drums = (['red', 'blue'] as const).map((who) => {
      const drum = prop(new THREE.CylinderGeometry(0.2, 0.2, 0.42, 40).rotateX(Math.PI / 2), metal(BRASS));
      drum.position.copy(place(LENGTH + 0.72, 0.3)).setZ(lanes[who]);
      return drum;
    });
    const board = new Board({ at: [7.4, 2.5], size: [4.2, 2.8], x: { from: 0, to: 8, label: 'time (s)', every: 2 }, y: { from: 0, to: 120, label: 'power (W)', every: 40 } });
    stage.props.add(hill, ...drums, board.group, ...Object.values(carts), ...Object.values(loads), ...Object.values(ropes).map((rope) => rope.mesh), ...Object.values(tags).map((tag) => tag.mesh));
    const pushes = (s: number, mass: number, unit: number) => {
      const { x, y } = place(s, 0.4);
      const g = (unit * mass) / 4;
      return [
        arrow('gravity', x, y, 0, -g),
        arrow('normal', x, y, -Math.sin(SLOPE) * Math.cos(SLOPE) * g, Math.cos(SLOPE) ** 2 * g),
        arrow('tension', x, y, Math.cos(SLOPE) * Math.sin(SLOPE) * g, Math.sin(SLOPE) ** 2 * g),
      ];
    };
    return {
      trail: [carts.red, carts.blue],
      bounds: { left: -1, right: 9.8, bottom: -0.75, top: 4.4 },
      draw({ t, red, blue }, { mass, speed }) {
        for (const [who, s, m] of [['red', red, mass], ['blue', blue, RIVAL.mass]] as const) {
          const z = lanes[who];
          carts[who].position.copy(place(s, 0)).setZ(z);
          carts[who].rotation.z = loads[who].rotation.z = SLOPE;
          const size = Math.cbrt(m / 3);
          loads[who].scale.setScalar(size);
          loads[who].position.copy(place(s, 0.4 + 0.15 * size)).setZ(z);
          ropes[who].set(place(s, 0.25).setZ(z), place(LENGTH + 0.72, 0.46).setZ(z));
          const at = place(s, 0.95 + 0.2 * size);
          tags[who].at(at.x, at.y, z).text = `${m} kg`;
        }
        for (const drum of drums) drum.rotation.z = -t * 4;
        board.draw((plot) => {
          const box = (p: number, end: number, color: string, edge: string) => {
            const now = Math.min(t, end);
            if (now > 0) plot.area([[0, p], [now, p]], color);
            plot.curve([[0, p], [end, p], [end, 0]], edge, { width: 7 });
          };
          box(power(RIVAL.mass, RIVAL.speed), LENGTH / RIVAL.speed, 'rgb(60 95 216 / 0.4)', COBALT);
          box(power(mass, speed), LENGTH / speed, 'rgb(240 101 74 / 0.45)', TOMATO);
        });
      },
      readouts: ({ red }, { mass, speed }) => [
        { label: 'Red’s power', value: `${power(mass, speed).toFixed(0)} W`, amount: power(mass, speed) / 120 },
        { label: 'Red’s work so far', value: `${(mass * G * red * Math.sin(SLOPE)).toFixed(0)} J`, amount: (mass * red) / 24 },
      ],
      forces: ({ red }, { mass }) => pushes(red, mass, 0.9),
      views: {
        cart: ({ red }, { mass }) => {
          const { x, y } = place(red, 0.4);
          return { focus: around(x, y, 2.6), forces: pushes(red, mass, 0.9) };
        },
        hill: ({ red, blue }) => ({
          focus: around(2.2, 1.6, 4.4, 1.2),
          forces: red + blue > 0.5 ? [arrow('length', 4.35, 0, 0, HEIGHT + 0.2, 'h')] : [],
        }),
        graph: () => ({ focus: board.frame, forces: [] }),
      },
    };
  },
});
