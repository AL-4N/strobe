import * as THREE from 'three';
import { block, clear, disc, flat, glass, Sheet, table, TOMATO, Trace, v } from '../stage/parts.ts';
import { BRASS, INK, metal, paint, post, prop, turned } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

const SPAN = 80;
/** Scene metres per centimetre along the bench. */
const SCALE = 0.1;
const AXIS = 1.95;
/** Height of the flame's tip above the axis, in scene metres. */
const TALL = 0.42;
const APERTURE = 0.85;
const SHOW = { lens: 20, focal: 15 };

/** Where the image forms, measured from the lens. Negative means the light never comes together. */
export const imageAt = (object: number, focal: number) => (Math.abs(object - focal) < 1e-9 ? Infinity : (focal * object) / (object - focal));

export default defineLevel({
  id: 'bring-it-into-focus',
  title: 'Bring it into focus',
  brief: 'The candle and the screen stay put, 80 cm apart. Pick a lens and slide it until the picture is sharp.',
  verb: 'Light the candle',
  overlayLabel: 'Distances',
  controls: {
    lens: { label: 'Lens position', symbol: '', unit: 'cm', min: 10, max: 70, step: 0.5, start: 40 },
    focal: { label: 'Focal length', symbol: 'f', unit: 'cm', min: 10, max: 25, step: 0.5, start: 15 },
  },
  goals: [
    { id: 'sharp', text: 'Get a sharp picture on the screen' },
    { id: 'triple', text: 'Make it sharp and three times the size' },
    { id: 'life', text: 'Make it sharp and exactly life size' },
  ],
  steps: {
    default: [
      {
        title: 'Every point sends light everywhere',
        text: 'Light leaves the tip of the flame in all directions. The lens catches the part that hits it and bends all of it toward one spot.',
        view: 'candle',
        values: SHOW,
        at: 0.35,
        ask: {
          question: 'You cover the top half of the lens with card. What happens to the picture?',
          choices: ['The top half goes missing', 'The bottom half goes missing', 'It’s all there, but dimmer'],
          right: 2,
          because: 'Every part of the lens makes the whole picture. Covering half only takes away half the light.',
        },
      },
      {
        title: 'Two rays that are easy to draw',
        text: 'A ray that comes in level leaves through the focal point. A ray through the middle of the lens goes straight on. Where those two cross, all the others do too.',
        view: 'lens',
        values: SHOW,
        at: 1,
      },
      {
        title: 'Finding the crossing',
        text: 'The closer the candle is to the lens, the farther away the picture forms. The picture is sharp when that spot lands on the screen.',
        sheet: ['lens'],
        math: '1/s_i = 1/f - 1/s_o',
        view: 'bench',
        values: SHOW,
        at: 1,
      },
      {
        title: 'How big it is',
        text: 'The ray through the middle makes two triangles with the same shape. The picture is as many times bigger as it is farther from the lens. It’s also upside down.',
        sheet: ['magnification'],
        math: 'M = -s_i/s_o',
        view: 'screen',
        values: SHOW,
        at: 1,
      },
      {
        title: 'Light works both ways',
        text: 'Swap the two distances and the picture is sharp again, but this time it’s small. Each lens shorter than 20 cm has two sharp spots.',
        math: '1/20 + 1/60 = 1/60 + 1/20 = 1/15',
        view: 'bench',
        values: { lens: 60, focal: 15 },
        at: 1,
      },
    ],
  },
  plan({ lens, focal }) {
    const image = imageAt(lens, focal);
    const miss = SPAN - lens - image;
    const real = image > 0 && Number.isFinite(image);
    const sharp = real && Math.abs(miss) <= 1.01;
    const size = (SPAN - lens) / lens;
    return {
      time: 2.4,
      at: (t) => ({ travel: Math.min(1, t / 1.5), picture: THREE.MathUtils.smoothstep(t, 1.4, 2.2) }),
      sounds: [{ at: 0, play: 'scrape', last: 0.25 }, ...(sharp ? [{ at: 2, play: 'ping' as const, loud: 0.6 }] : [])],
      result: {
        headline: sharp ? (near(size, 1, 0.03) ? 'Sharp, and exactly life size' : `Sharp, and ${size > 1 ? `${size.toFixed(1)} times as big` : `${(1 / size).toFixed(1)} times smaller`}`) : !real ? 'No picture: the light never comes together' : `Blurry. The light meets ${Math.abs(miss).toFixed(0)} cm ${miss > 0 ? 'before' : 'past'} the screen`,
        met: met({ sharp, triple: sharp && near(size, 3, 0.1), life: sharp && near(size, 1, 0.03) }),
      },
    };
  },
  rig(stage) {
    table(stage, -1.1, 9.4, { light: -0.7, height: 3.7 });
    const wax = turned([[0, 0], [0.17, 0], [0.17, AXIS - TALL - 0.36], [0.13, AXIS - TALL - 0.33], [0, AXIS - TALL - 0.35]], paint('#fff4dc', 0.5));
    wax.position.y = 0.12;
    const flame = new THREE.Mesh(new THREE.LatheGeometry(outline(1).map(([r, y]) => new THREE.Vector2(r, y)), 40), new THREE.MeshBasicMaterial({ color: '#ffd35a' }));
    flame.position.y = AXIS - TALL;
    const heart = new THREE.Mesh(new THREE.LatheGeometry(outline(0.5).map(([r, y]) => new THREE.Vector2(r, y)), 32), new THREE.MeshBasicMaterial({ color: '#ff7a3c' }));
    heart.position.set(0, AXIS - TALL + 0.02, 0.1);
    const rail = block(9, 0.08, 0.16, metal(BRASS), 4.1, 0.06);
    const holder = new THREE.Group();
    const lensShape = clear(prop(new THREE.SphereGeometry(1, 48, 32), glass('#bfe6ff', 0.5), 0, AXIS));
    const ring = prop(new THREE.TorusGeometry(APERTURE + 0.03, 0.045, 16, 72).rotateY(Math.PI / 2), metal(BRASS), 0, AXIS);
    holder.add(lensShape, ring, post(0, 0, 0.1, AXIS - APERTURE, 0.045, metal(BRASS)), block(0.4, 0.14, 0.5, paint(INK), 0, 0.12));
    // The screen really faces the lens. It's turned part of the way toward you so you can see the picture.
    const screen = new THREE.Group();
    screen.position.x = SPAN * SCALE;
    screen.rotation.y = -0.85;
    const sheet = new Sheet(2.1, 3.1);
    sheet.mesh.position.set(0, AXIS - 0.12, 0.05);
    screen.add(block(2.25, 3.25, 0.08, paint(INK), 0, AXIS - 0.12), sheet.mesh, block(0.9, 0.1, 0.6, paint(INK), 0, 0.05), post(0, -0.02, 0, 0.5, 0.05, metal(BRASS)));
    const colors = ['#d8302a', '#f08a1c', '#2f9e5a'];
    const rays = colors.map((color) => new Trace(0.017, flat(color)));
    const tips = colors.map((color) => new Trace(0.017, flat(color, 0.38)));
    const focus = [0, 1].map(() => clear(prop(new THREE.SphereGeometry(0.06, 24, 16), paint(TOMATO))));
    stage.props.add(wax, disc(0.34, 0.12, metal(BRASS), 0, 0.06), post(0, 0, AXIS - TALL - 0.24, AXIS - TALL + 0.06, 0.012, paint(INK)), flame, heart, rail, holder, screen, ...rays.map((one) => one.mesh), ...tips.map((one) => one.mesh), ...focus);
    /** Height at the screen of light from the tip of the flame that crossed the lens at `at`. */
    const land = (at: number, lens: number, focal: number, distance: number) => {
      const slope = (at - TALL) / lens - at / focal;
      return at + slope * distance;
    };
    const distances = ({ lens, focal }: typeof SHOW) => {
      const image = imageAt(lens, focal);
      return [
        arrow('length', 0, 0.62, lens * SCALE, 0, 'd_o'),
        ...(image > 0 && image < 90 ? [arrow('length', lens * SCALE, 0.62, image * SCALE, 0, 'd_i')] : []),
        arrow('length', lens * SCALE, 0.95, focal * SCALE, 0, 'f'),
      ];
    };
    return {
      bounds: { left: -0.9, right: 9.1, bottom: -0.7, top: 4.4 },
      draw({ travel, picture }, { lens, focal }) {
        holder.position.x = lens * SCALE;
        // A stronger lens is a fatter one.
        lensShape.scale.set(2.4 / focal, APERTURE, APERTURE);
        focus.forEach((dot, i) => dot.position.set((lens + (i ? -focal : focal)) * SCALE, AXIS, 0));
        const beyond = SPAN - lens;
        // Level ray, middle ray, and one low on the lens.
        [TALL, 0, -APERTURE * 0.75].forEach((at, i) => {
          rays[i]!.draw([v(0, AXIS + TALL), v(lens * SCALE, AXIS + at), v(SPAN * SCALE, AXIS + land(at, lens, focal, beyond))], travel);
          // The same rays carry on past the screen, faintly, so you can see where they would meet.
          const image = imageAt(lens, focal);
          const on = image > beyond && image < beyond + 14 ? image : 0;
          tips[i]!.draw(on ? [v(SPAN * SCALE, AXIS + land(at, lens, focal, beyond)), v((lens + on) * SCALE, AXIS + land(at, lens, focal, on))] : [], travel >= 1 ? 1 : 0);
        });
        const image = imageAt(lens, focal);
        const blur = Number.isFinite(image) ? Math.min(1.6, (APERTURE * Math.abs(beyond - image)) / Math.abs(image)) : APERTURE;
        sheet.draw([lens, focal, picture.toFixed(2)].join(), (pen, w, h) => {
          pen.fillStyle = '#39345f';
          pen.fillRect(0, 0, w, h);
          if (!picture) return;
          const unit = w / 2.1;
          const middle = [w / 2, h / 2 - 0.12 * unit] as const;
          const scale = (beyond / lens) * unit;
          // A blurred picture is the sharp one smeared over a disc.
          const copies = blur < 0.02 ? 1 : 180;
          pen.globalAlpha = copies === 1 ? picture : (picture * 5) / copies;
          pen.globalCompositeOperation = copies === 1 ? 'source-over' : 'lighter';
          for (let i = 0; i < copies; i++) {
            const r = Math.sqrt(i / copies) * blur * unit;
            const [x, y] = [middle[0] + r * Math.cos(i * 2.4), middle[1] + r * Math.sin(i * 2.4)];
            for (const [part, color] of [[1, '#ffc93f'], [0.5, '#ff7a3c']] as const) {
              pen.fillStyle = color;
              pen.beginPath();
              const edge = outline(part);
              edge.forEach(([a, b], n) => (n ? pen.lineTo(x + a * scale, y + (b - TALL) * scale) : pen.moveTo(x + a * scale, y + (b - TALL) * scale)));
              [...edge].reverse().forEach(([a, b]) => pen.lineTo(x - a * scale, y + (b - TALL) * scale));
              pen.fill();
            }
          }
          pen.globalCompositeOperation = 'source-over';
        });
      },
      readouts: (_, { lens, focal }) => {
        const image = imageAt(lens, focal);
        const real = image > 0 && image < 1000;
        return [
          { label: 'Light meets at', value: real ? `${image.toFixed(1)} cm` : 'nowhere', amount: real ? image / 80 : 0 },
          { label: 'Lens to screen', value: `${(SPAN - lens).toFixed(1)} cm`, amount: (SPAN - lens) / 80 },
        ];
      },
      forces: (_, values) => distances(values),
      drag: ({ x }) => ({ lens: x / SCALE }),
      views: {
        candle: (_, { lens }) => ({ focus: { left: -0.6, right: Math.max(2.6, lens * SCALE + 0.6), bottom: 0.5, top: 3.1, center: true }, forces: [arrow('ray', 0, AXIS + TALL, -0.5, 0.42), arrow('ray', 0, AXIS + TALL, 0.1, 0.66), arrow('ray', 0, AXIS + TALL, 0.66, 0.3)] }),
        lens: (_, { lens, focal }) => ({ focus: around(lens * SCALE + 0.6, AXIS, 2.9), forces: [arrow('length', lens * SCALE, AXIS, focal * SCALE, 0, 'f')] }),
        bench: (_, values) => ({ focus: { left: -0.6, right: 9, bottom: 0, top: 3.8, center: true }, forces: distances(values) }),
        screen: (_, { lens }) => ({ focus: around(7.6, AXIS, 3.6), forces: [arrow('length', 6.7, AXIS, 0, -TALL * ((SPAN - lens) / lens), 'h_i')] }),
      },
    };
  },
});

/** Half of a flame's outline as [half width, height]. */
function outline(part: number): [number, number][] {
  return Array.from({ length: 41 }, (_, i) => {
    const s = i / 40;
    return [0.17 * part * Math.sin(Math.PI * s ** 0.72) * (1 - 0.35 * s), 2 * TALL * part * s];
  });
}
