import * as THREE from 'three';
import { block, clear, flat, Sheet, table, Trace, v } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, post, prop } from '../stage/props.ts';
import { hue } from './bright-is-not-enough.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

/** One scene metre is this many millimetres on the screen. */
const MM = 10;
const [SLITS, EDGE, AXIS] = [-1.45, 1.9, 2.3];
const [WIDE, TALL] = [4.1, 3.5];
const SHOW = { wavelength: 600, gap: 0.12, distance: 2 };

/** Distance between bright stripes in millimetres. Wavelength in nm, slit gap in mm, distance in m. */
export const spacing = (wavelength: number, gap: number, distance: number) => (wavelength * 1e-3 * distance) / gap;

/** From dark to full brightness in 32 steps, because the ripples ask for thousands of them. */
const shades = (wavelength: number) => Array.from({ length: 33 }, (_, i) => new THREE.Color('#15122e').lerp(new THREE.Color(hue(wavelength)), i / 32).getStyle());

export default defineLevel({
  id: 'stripes-of-light',
  title: 'Stripes of light',
  brief: 'Light goes through two thin slits side by side and lands on a screen as a row of stripes. Make them the right distance apart.',
  verb: 'Shine',
  overlayLabel: 'Distances',
  controls: {
    wavelength: { label: 'Wavelength', symbol: 'λ', unit: 'nm', min: 400, max: 700, step: 10, start: 650 },
    gap: { label: 'Slit gap', symbol: 'd', unit: 'mm', min: 0.05, max: 0.5, step: 0.01, start: 0.25 },
    distance: { label: 'Screen', symbol: 'L', unit: 'm', min: 1, max: 3, step: 0.1, start: 2 },
  },
  goals: [
    { id: 'ten', text: 'Make bright stripes 10 mm apart' },
    { id: 'blue', text: 'Do it with blue light, below 490 nm' },
    { id: 'wide', text: 'Do it with the slits at least 0.15 mm apart' },
  ],
  steps: {
    default: [
      {
        title: 'Two slits, many stripes',
        text: 'Each slit sends out its own ripples. In some directions crest meets crest and the light is bright. In between, crest meets trough and it goes dark.',
        view: 'whole',
        values: SHOW,
        at: 1,
        ask: {
          question: 'Light goes through two slits. Why aren’t there just two stripes?',
          choices: ['The light from the two slits adds and cancels', 'It bounces off the edges of the slits', 'The slits split it into colors'],
          right: 0,
          because: 'Cover one slit and the stripes vanish, even though half the light is still there. It takes two waves to cancel.',
        },
      },
      {
        title: 'One path is a little longer',
        text: 'To reach a spot off to the side, light from one slit travels farther. If the extra is a whole number of wavelengths, the crests still line up.',
        sheet: ['twoSlits', 'wholeWaves'],
        math: 'd sin θ = mλ',
        view: 'slits',
        values: SHOW,
        at: 1,
      },
      {
        title: 'From angles to millimeters',
        text: 'The angles are tiny, so the stripes come out evenly spaced. The ripples in the picture are drawn far too big. Real ones are thousands of times smaller.',
        sheet: ['stripes'],
        math: 'Δy = {λL}/d',
        view: 'screen',
        values: SHOW,
        at: 1,
      },
      {
        title: 'Blue packs tighter',
        text: 'Blue light has a shorter wavelength, so you don’t have to go as far to the side to fall one whole wave behind.',
        math: 'Δy ∝ λ',
        view: 'screen',
        values: { ...SHOW, wavelength: 450 },
        at: 1,
      },
      {
        title: 'Closer slits, wider stripes',
        text: 'With the slits close together it takes a bigger angle to make the same extra distance. It works backward too: measure the stripes and you know the wavelength.',
        math: 'λ = {d Δy}/L',
        view: 'whole',
        values: { ...SHOW, gap: 0.08 },
        at: 1,
        scrub: 'Move the light',
      },
    ],
  },
  plan({ wavelength, gap, distance }) {
    const apart = spacing(wavelength, gap, distance);
    const ten = near(apart, 10, 0.2);
    return {
      time: 2.2,
      at: (t) => ({ gone: Math.min(1, t / 1.5) }),
      sounds: [{ at: 0, play: 'click' }, ...(ten ? [{ at: 1.5, play: 'ping' as const }] : [])],
      result: {
        headline: `Bright stripes ${apart.toFixed(1)} mm apart`,
        met: met({ ten, blue: ten && wavelength < 490, wide: ten && gap >= 0.15 - 1e-9 }),
      },
    };
  },
  rig(stage) {
    table(stage, -4.2, 6.5, { light: -3.75, height: 3.3 });
    const lens = metal(BRASS);
    const beam = clear(prop(new THREE.BoxGeometry(1, 0.34, 0.2), flat('#ff0000', 0.75), -2.3, AXIS));
    // The plate with the two slits, cut open along the beam so you can see through it.
    const plates = [0, 1, 2].map(() => prop(new THREE.BoxGeometry(0.09, 1, 1.1), paint(INK), SLITS, AXIS));
    const map = new Sheet(EDGE - SLITS, TALL, 80);
    map.mesh.position.set((EDGE + SLITS) / 2, AXIS, -0.3);
    const screen = new Sheet(WIDE, TALL);
    screen.mesh.position.set(EDGE + WIDE / 2 + 0.12, AXIS, 0.05);
    const lanes = [-1, 0, 1].map(() => new Trace(0.014, flat(CHALK)));
    stage.props.add(
      block(1.3, 0.75, 0.75, paint(INK), -3.35, AXIS), prop(new THREE.CylinderGeometry(0.24, 0.24, 0.2, 40).rotateZ(Math.PI / 2), lens, -2.62, AXIS), post(-3.35, 0, 0, AXIS - 0.3, 0.06, lens), prop(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 48), paint(INK), -3.35, 0.04),
      beam, ...plates, map.mesh, screen.mesh, ...lanes.map((one) => one.mesh),
      block(EDGE - SLITS, TALL + 0.1, 0.06, paint('#15122e'), (EDGE + SLITS) / 2, AXIS, -0.37), block(WIDE + 0.14, TALL + 0.14, 0.1, paint(INK), EDGE + WIDE / 2 + 0.12, AXIS, -0.02),
      ...[0, 1].map((i) => post(EDGE + 0.6 + i * 3.1, -0.1, 0, 0.6, 0.05, lens)), post(SLITS, -0.35, 0, 0.7, 0.05, lens),
    );
    /** Half the distance between the drawn slits. Drawn far bigger than life. */
    const half = (gap: number) => 0.14 + gap * 0.5;
    const apartIn = ({ wavelength, gap, distance }: typeof SHOW) => spacing(wavelength, gap, distance) / MM;
    const marks = (values: typeof SHOW) => {
      const apart = apartIn(values);
      return [arrow('length', EDGE + 2.6, AXIS, 0, apart, 'Δy'), arrow('length', SLITS, 0.38, EDGE - SLITS, 0, 'L'), arrow('length', SLITS - 0.22, AXIS - half(values.gap), 0, 2 * half(values.gap), 'd')];
    };
    const all = { left: -4.05, right: 6.3, bottom: -0.65, top: 4.4 };
    return {
      bounds: all,
      draw({ gone }, values) {
        const { wavelength, gap, distance } = values;
        const apart = apartIn(values);
        const s = half(gap);
        const color = hue(wavelength);
        (beam.material as THREE.MeshBasicMaterial).color.set(color);
        beam.visible = gone > 0;
        const cut = 0.045;
        [[AXIS + s + cut, 4.15], [AXIS - s + cut, AXIS + s - cut], [0.55, AXIS - s - cut]].forEach(([low, high], i) => {
          plates[i]!.scale.y = high! - low!;
          plates[i]!.position.y = (low! + high!) / 2;
        });
        // Ripples whose bright lanes run to the bright stripes. The fine ones are drawn wider so they can be seen.
        const wave = (2 * s * apart) / (EDGE - SLITS);
        const drawn = Math.max(0.16, wave);
        const steps = Math.round(gone * 24);
        map.draw([wavelength, gap, distance, steps].join(), (pen, w, h) => {
          pen.fillStyle = '#15122e';
          pen.fillRect(0, 0, w, h);
          const tones = shades(wavelength);
          const cell = 3;
          for (let i = 0; i < (w * steps) / 24; i += cell) {
            for (let j = 0; j < h; j += cell) {
              const [x, y] = [(i / w) * (EDGE - SLITS), TALL / 2 - (j / h) * TALL];
              const [a, b] = [Math.hypot(x, y - s), Math.hypot(x, y + s)];
              const lane = Math.cos((Math.PI * (a - b)) / wave) ** 2;
              const crest = 0.5 + 0.5 * Math.cos((Math.PI * (a + b)) / drawn);
              pen.fillStyle = tones[Math.round(32 * lane * (0.25 + 0.75 * crest) * Math.min(1, 1.1 - x * 0.12))]!;
              pen.fillRect(i, j, cell, cell);
            }
          }
        });
        screen.draw([wavelength, gap, distance, gone >= 1].join(), (pen, w, h) => {
          const unit = h / TALL;
          const tones = shades(wavelength);
          for (let j = 0; j < h; j += 2) {
            const y = (h / 2 - j) / unit;
            const light = gone >= 1 ? Math.cos((Math.PI * y) / apart) ** 2 * Math.exp(-((y / 2.1) ** 2)) : 0;
            pen.fillStyle = tones[Math.round(32 * light)]!;
            pen.fillRect(0, j, w * 0.77, 2);
          }
          pen.fillStyle = CHALK;
          pen.fillRect(w * 0.77, 0, w * 0.23, h);
          pen.fillStyle = INK;
          pen.font = `700 ${unit * 0.2}px "Gabarito Variable", sans-serif`;
          pen.textBaseline = 'middle';
          for (let mm = -17; mm <= 17; mm++) {
            const y = h / 2 - (mm / MM) * unit;
            pen.fillRect(w * 0.77, y - 1, unit * (mm % 5 ? 0.12 : 0.24), mm % 5 ? 2 : 4);
            if (mm % 5 === 0) pen.fillText(`${Math.abs(mm)}${mm === 15 ? ' mm' : ''}`, w * 0.77 + unit * 0.32, y);
          }
        });
        lanes.forEach((lane, i) => {
          const y = (i - 1) * apart;
          lane.draw(gone >= 1 && Math.abs(y) < TALL / 2 ? [v(SLITS, AXIS, -0.1), v(EDGE, AXIS + y, -0.1)] : []);
        });
      },
      readouts: (_, { wavelength, gap, distance }) => {
        const apart = spacing(wavelength, gap, distance);
        return [{ label: 'Stripe gap', value: `${apart.toFixed(1)} mm`, amount: Math.min(1, apart / 20) }];
      },
      forces: (_, values) => marks(values),
      views: {
        whole: (_, values) => ({ focus: { ...all, bottom: 0, center: true }, forces: marks(values) }),
        screen: (_, values) => ({ focus: around(EDGE + WIDE / 2, AXIS, 3.7), forces: marks(values).slice(0, 1) }),
        slits: (_, values) => {
          const s = half(values.gap);
          const y = apartIn(values);
          const reach = (from: number) => arrow('ray', SLITS, AXIS + from, (EDGE - SLITS) * 0.42, (y - from) * 0.42);
          return { focus: around(SLITS + 0.75, AXIS + 0.15, 2.5), forces: [{ ...reach(s), label: 'shorter' }, { ...reach(-s), label: 'longer' }, arrow('length', SLITS - 0.2, AXIS - s, 0, 2 * s, 'd')] };
        },
      },
    };
  },
});
