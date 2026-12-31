import * as THREE from 'three';
import { ball, block, COBALT, Dial, disc, flat, table, TOMATO, Trace, v } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, post, prop } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met } from './kit.ts';

const SOUND = 340;
/** Scene metres per metre, and scene metres a second for the slowed-down waves. */
const SCALE = 2;
const SHOWN = 2.4;
const EAR = 8;
const FRONT = 4.2;
const LANES = { red: 2.75, blue: 0.95 };
const HEIGHT = 0.42;
const SHOW = { offset: 0.5, frequency: 340 };

/** Loudness of two equal sounds arriving this far apart: 0 is silence, 1 is as loud as they get. */
export const loudness = (offset: number, frequency: number) => Math.abs(Math.cos((Math.PI * offset * frequency) / SOUND));

export default defineLevel({
  id: 'quiet-spot',
  title: 'Quiet spot',
  brief: 'Two speakers play the same note into one microphone. Slide the blue one back until it hears nothing.',
  verb: 'Play the note',
  overlayLabel: 'Wavelength',
  controls: {
    offset: { label: 'Blue back by', symbol: 'd', unit: 'm', min: 0, max: 2, step: 0.01, start: 0.8 },
    frequency: { label: 'Note', symbol: 'f', unit: 'Hz', min: 170, max: 850, step: 10, start: 340 },
  },
  goals: [
    { id: 'quiet', text: 'Make silence at the microphone' },
    { id: 'high', text: 'Silence a note of 680 Hz or higher' },
    { id: 'loud', text: 'Full loudness, with blue at least 0.5 m back' },
  ],
  steps: {
    default: [
      {
        title: 'Sound comes in waves',
        text: 'Each speaker pushes the air and lets it go, over and over. High on the line means squeezed air, low means thin air. One full ripple is a wavelength.',
        sheet: ['wave'],
        math: 'λ = 340/340 = 1  "m"',
        view: 'wave',
        values: SHOW,
        at: 1,
        ask: {
          question: 'Both speakers are equally loud. Can turning on the second one make it quieter?',
          choices: ['Yes', 'No'],
          right: 0,
          because: 'If one squeezes the air exactly when the other thins it, the two cancel.',
        },
      },
      {
        title: 'Two pushes at one place',
        text: 'The microphone feels both waves at once, so they add. Here one pushes up exactly as hard as the other pulls down, and the sum is nothing.',
        math: 'y = y_1 + y_2 = 0',
        view: 'ear',
        values: SHOW,
        at: 'peak',
        scrub: 'Move the clock',
      },
      {
        title: 'Half a ripple late',
        text: 'Blue’s sound travels an extra 0.5 m, which is half of its 1 m wavelength. So it arrives exactly out of step.',
        math: 'd = λ/2,  {3λ}/2,  {5λ}/2 …',
        view: 'both',
        values: SHOW,
        at: 1,
      },
      {
        title: 'A whole ripple late',
        text: 'Set blue back by a full wavelength and it’s in step again. The two add up, and it’s as loud as if they stood side by side.',
        sheet: ['wholeWaves'],
        math: 'd = λ,  2λ,  3λ …',
        view: 'both',
        values: { offset: 1, frequency: 340 },
        at: 1,
      },
      {
        title: 'Where did the sound go?',
        text: 'Nowhere. It’s silent here but louder somewhere else, and the total energy stays the same. A higher note has a shorter ripple, so a smaller step is enough to cancel it.',
        math: 'd = λ/2 = v/{2f}',
        view: 'ear',
        values: { offset: 0.25, frequency: 680 },
        at: 1,
      },
    ],
  },
  plan({ offset, frequency }) {
    const loud = loudness(offset, frequency);
    const quiet = loud <= 0.04;
    const arrive = (EAR - FRONT + offset * SCALE) / SHOWN;
    const wave = ((SOUND / frequency) * SCALE) / SHOWN;
    // Pick the moment when the red wave peaks at the microphone, once both have arrived.
    const crest = (EAR - FRONT) / SHOWN + wave / 4;
    const peak = crest + Math.ceil(Math.max(0, arrive - crest) / wave) * wave;
    return {
      time: 5.2,
      marks: { peak },
      at: (t) => ({ t }),
      sounds: [
        // What the microphone hears: red on its own, then both together.
        { at: (EAR - FRONT) / SHOWN, play: 'tone', pitch: frequency, loud: 0.5, last: arrive - (EAR - FRONT) / SHOWN },
        { at: arrive, play: 'tone', pitch: frequency, loud: quiet ? 0 : loud, last: 5.2 - arrive },
      ],
      result: {
        headline: quiet ? 'Silence' : loud >= 0.985 ? 'As loud as it gets' : `${Math.round(loud * 100)}% as loud as the two together could be`,
        met: met({ quiet, high: quiet && frequency >= 680, loud: loud >= 0.985 && offset >= 0.5 }),
      },
    };
  },
  rig(stage) {
    table(stage, -0.9, 9.7, { light: 1.4, height: 3.5 });
    const speaker = (color: string, y: number) => {
      const group = new THREE.Group();
      group.position.y = y;
      const cone = prop(new THREE.ConeGeometry(0.32, 0.2, 48, 1, true).rotateZ(Math.PI / 2), paint(INK, 0.6), 0.36, 0);
      (cone.material as THREE.Material).side = THREE.DoubleSide;
      const cap = prop(new THREE.SphereGeometry(0.1, 28, 20), paint(CHALK), 0.33, 0);
      const ring = prop(new THREE.TorusGeometry(0.34, 0.04, 14, 56).rotateY(Math.PI / 2), metal(BRASS), 0.41, 0);
      group.add(block(0.8, 1, 0.85, paint(color)), cone, cap, ring);
      return { group, cap };
    };
    const [red, blue] = [speaker(TOMATO, LANES.red), speaker(COBALT, LANES.blue)];
    red.group.position.x = FRONT - 0.42;
    const traces = { red: new Trace(0.035, flat('#ffd8cd')), blue: new Trace(0.035, flat('#c9d5ff')) };
    const mic = new THREE.Group();
    const middle = (LANES.red + LANES.blue) / 2;
    const tip = prop(new THREE.SphereGeometry(0.2, 36, 24), metal(BRASS), EAR, middle);
    mic.add(tip, prop(new THREE.CylinderGeometry(0.1, 0.075, 0.6, 28), paint(INK), EAR, middle - 0.42), post(EAR, 0, 0, middle - 0.6, 0.04, metal(BRASS)), disc(0.32, 0.07, paint(INK), EAR, 0.035));
    const dial = new Dial(0.62, [[0, '0'], [0.5, '½'], [1, 'full']], { title: 'loudness', sweep: Math.PI, from: Math.PI }).at(EAR + 0.75, 3.35, -0.3);
    stage.props.add(
      red.group, blue.group, ...Object.values(traces).map((one) => one.mesh), mic, dial.group, post(EAR + 0.75, -0.35, 0, 2.75, 0.045, metal(BRASS)),
      ...[-0.25, 0.25].map((z) => post(FRONT - 0.42, z, 0, LANES.red - 0.5, 0.05, paint(INK))), block(4.9, 0.4, 0.7, paint(INK), 1.95, 0.2), ball(0.05, metal(BRASS), EAR, LANES.red), ball(0.05, metal(BRASS), EAR, LANES.blue),
    );
    const start = (who: 'red' | 'blue', offset: number) => (who === 'red' ? FRONT : FRONT - offset * SCALE);
    /** Height of a wave at x. Zero until it has had time to get there. */
    const wave = (who: 'red' | 'blue', x: number, t: number, { offset, frequency }: typeof SHOW) => {
      const gone = t * SHOWN - (x - start(who, offset));
      if (gone <= 0) return 0;
      const long = (SOUND / frequency) * SCALE;
      return HEIGHT * Math.sin((2 * Math.PI * gone) / long) * Math.min(1, gone / 0.25);
    };
    const line = (who: 'red' | 'blue', t: number, values: typeof SHOW) => {
      const from = start(who, values.offset);
      return Array.from({ length: 121 }, (_, i) => { const x = from + ((EAR - from) * i) / 120; return v(x, LANES[who] + wave(who, x, t, values)); });
    };
    const pushes = (t: number, values: typeof SHOW) => {
      const [a, b] = [wave('red', EAR, t, values), wave('blue', EAR, t, values)];
      return [arrow('push', EAR - 0.42, middle, 0, a * 1.5, 'red'), arrow('push', EAR + 0.42, middle, 0, b * 1.5, 'blue'), ...(Math.abs(a + b) > 0.05 ? [arrow('net', EAR, middle, 0, (a + b) * 1.5, 'sum')] : [])];
    };
    const ripple = ({ offset, frequency }: typeof SHOW, x = start('blue', offset) + 0.4) => arrow('length', x, LANES.blue - 0.62, (SOUND / frequency) * SCALE, 0, 'λ');
    const step = ({ offset }: typeof SHOW) => (offset > 0.05 ? [arrow('length', FRONT, (LANES.red + LANES.blue) / 2 - 0.05, -offset * SCALE, 0, 'd')] : []);
    return {
      bounds: { left: -0.7, right: 9.5, bottom: -0.7, top: 4.4 },
      draw({ t }, values) {
        blue.group.position.x = start('blue', values.offset) - 0.42;
        for (const who of ['red', 'blue'] as const) {
          traces[who].draw(line(who, t, values));
          const long = (SOUND / values.frequency) * SCALE;
          (who === 'red' ? red : blue).cap.position.x = 0.33 + (t > 0 ? 0.05 * Math.sin((2 * Math.PI * t * SHOWN) / long) : 0);
        }
        const sum = wave('red', EAR, t, values) + wave('blue', EAR, t, values);
        tip.position.y = middle + sum * 0.4;
        const both = (EAR - start('blue', values.offset)) / SHOWN;
        const one = (EAR - FRONT) / SHOWN;
        const now = 0.5 * THREE.MathUtils.smoothstep(t, one, one + 0.4);
        dial.set(now + (loudness(values.offset, values.frequency) - now) * THREE.MathUtils.smoothstep(t, both, both + 0.4));
      },
      readouts: (_, { offset, frequency }) => [
        { label: 'Wavelength', value: `${(SOUND / frequency).toFixed(2)} m`, amount: SOUND / frequency / 2 },
        { label: 'Ripples late', value: ((offset * frequency) / SOUND).toFixed(2), amount: (offset * frequency) / SOUND / 5 },
      ],
      forces: (_, values) => [ripple(values), ...step(values)],
      drag: ({ x }) => ({ offset: (FRONT - 0.42 - x) / SCALE }),
      views: {
        wave: (_, values) => ({ focus: around(start('blue', values.offset) + 1.2, LANES.blue + 0.2, 2.8, 1.5), forces: [ripple(values)] }),
        ear: ({ t }, values) => ({ focus: around(EAR - 0.7, middle, 3.1), forces: pushes(t, values) }),
        both: (_, values) => ({ focus: { left: 0.4, right: 9.4, bottom: 0, top: 4.1, center: true }, forces: [ripple(values), ...step(values)] }),
      },
    };
  },
});
