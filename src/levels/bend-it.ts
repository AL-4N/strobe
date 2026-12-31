import * as THREE from 'three';
import { block, COBALT, flat, painted, Sheet, table, TOMATO, Trace, v } from '../stage/parts.ts';
import { BRASS, CHALK, INK, metal, paint, prop } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

/** Scene metres per centimetre. */
const SCALE = 0.44;
const FLOOR = 0.75;
const TARGET = 8;
const EDGE = { left: -4, right: 13, top: 8.6 };
/** Centimetres a second on screen, for each 10⁵ m/s. */
const PACE = 1.82;
const PARTICLES = [
  { name: 'proton', mass: 1, charge: 1 },
  { name: 'alpha', mass: 4, charge: 2 },
];
const SHOW = { field: 0.21, speed: 8, kind: 0 };

/** Radius of the path in centimetres. Speed in units of 10⁵ m/s, field in tesla. */
export const bend = (kind: number, speed: number, field: number) => (0.1044 * PARTICLES[kind]!.mass * speed) / (PARTICLES[kind]!.charge * field);

export default defineLevel({
  id: 'bend-it',
  title: 'Bend it',
  brief: 'Particles shoot up into a magnetic field and curve around. Land them on the red target, 8 cm to the right.',
  verb: 'Fire',
  overlayLabel: 'Force arrows',
  controls: {
    field: { label: 'Magnetic field', symbol: 'B', unit: 'T', min: -0.5, max: 0.5, step: 0.01, start: -0.15 },
    speed: { label: 'Speed', symbol: 'v', unit: '×10⁵ m/s', min: 1, max: 10, step: 0.5, start: 5 },
    kind: { label: 'Particle', symbol: '', unit: '', min: 0, max: 1, step: 1, start: 0, names: ['Proton', 'Alpha'] },
  },
  goals: [
    { id: 'proton', text: 'Land a proton on the target' },
    { id: 'alpha', text: 'Land an alpha particle on it' },
    { id: 'fast', text: 'Hit it at full speed' },
  ],
  steps: {
    default: [
      {
        title: 'A force that only pulls sideways',
        text: 'The dots are field lines pointing out at you. The force on the proton is square to the field and square to its velocity, so it always points to the side.',
        sheet: ['magnetForce'],
        math: 'F = qvB sin 90° = qvB',
        view: 'particle',
        values: SHOW,
        at: 0.2,
        ask: {
          question: 'The magnetic force acts the whole way round. Does the proton speed up?',
          choices: ['Yes', 'No, it only turns', 'No, it slows down'],
          right: 1,
          because: 'A force square to the motion does no work. It can turn the proton but can’t change its speed.',
        },
      },
      {
        title: 'Always sideways makes a circle',
        text: 'The force turns with the proton, so it always points at the same center. That’s exactly what circular motion needs.',
        math: 'qvB = m v^2/r',
        view: 'path',
        values: SHOW,
        at: 0.35,
        scrub: 'Move the proton',
      },
      {
        title: 'What sets the radius',
        text: 'More momentum makes a wider circle. More charge or a stronger field makes a tighter one. It lands two radii away.',
        math: ['r = {mv}/{qB}', 'd = 2r'],
        view: 'path',
        values: SHOW,
        at: 1,
      },
      {
        title: 'Same shot, heavier particle',
        text: 'An alpha has four times the mass and twice the charge of a proton. At the same speed its circle is twice as wide. That’s how a mass spectrometer sorts atoms.',
        math: 'r_α = {(4m)v}/{(2q)B} = 2r_p',
        view: 'path',
        values: { field: 0.42, speed: 8, kind: 1 },
        at: 1,
      },
    ],
  },
  plan({ field, speed, kind }) {
    const straight = Math.abs(field) < 1e-9;
    const r = straight ? 1e6 : Math.abs(bend(kind, speed, field));
    const side = field >= 0 ? 1 : -1;
    const pace = PACE * speed;
    const place = (gone: number) => {
      const a = gone / r;
      return { x: side * r * (1 - Math.cos(a)), y: r * Math.sin(a), vx: side * Math.sin(a), vy: Math.cos(a) };
    };
    // Follow the circle until it lands on the plate or leaves the field.
    let gone = Math.PI * r;
    for (let s = 0.05; s < Math.PI * r; s += 0.05) {
      const { x, y } = place(s);
      if (x > EDGE.right || x < EDGE.left || y > EDGE.top) { gone = s; break; }
    }
    const landed = gone >= Math.PI * r - 1e-9;
    const spot = side * 2 * r;
    const hit = landed && near(spot, TARGET, 0.25);
    return {
      time: gone / pace,
      at: (t) => ({ ...place(Math.min(gone, pace * t)), part: Math.min(1, (pace * t) / gone), gone: Math.min(gone, pace * t), r: side * r }),
      sounds: [{ at: 0, play: 'pop', loud: 0.6 }, ...(landed ? [{ at: gone / pace, play: 'tick' as const }] : [])],
      result: {
        headline: hit ? 'On target' : side < 0 ? 'Bent the wrong way' : !landed ? 'It left the field before it could come round' : `Landed at ${spot.toFixed(1)} cm, ${Math.abs(spot - TARGET).toFixed(1)} cm too ${spot > TARGET ? 'far' : 'short'}`,
        met: met({ proton: hit && kind === 0, alpha: hit && kind === 1, fast: hit && speed >= 10 - 1e-6 }),
      },
    };
  },
  rig(stage) {
    table(stage, -2.5, 6.6, { light: -2, height: 3.6 });
    const [wide, tall] = [(EDGE.right - EDGE.left) * SCALE, EDGE.top * SCALE];
    const middle = ((EDGE.right + EDGE.left) / 2) * SCALE;
    const sheet = new Sheet(wide, tall);
    sheet.mesh.position.set(middle, FLOOR + tall / 2, -0.44);
    const brass = metal(BRASS);
    const strip = new Sheet((EDGE.right - 0.6) * SCALE, 0.34);
    strip.mesh.position.set(((EDGE.right + 0.6) / 2) * SCALE, FLOOR - 0.24, 0.46);
    strip.draw('scale', (pen, w, h) => {
      pen.fillStyle = CHALK;
      pen.fillRect(0, 0, w, h);
      pen.fillStyle = INK;
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';
      pen.font = `700 ${h * 0.55}px "Gabarito Variable", sans-serif`;
      for (let i = 1; i <= 12; i++) {
        const x = ((i - 0.6) / (EDGE.right - 0.6)) * w;
        pen.fillRect(x - 1, 0, 3, h * 0.24);
        if (i % 2 === 0) pen.fillText(`${i}`, x, h * 0.64);
      }
    });
    const trail = new Trace(0.03, flat(TOMATO));
    const dots = PARTICLES.map(({ charge }, i) =>
      painted([
        [new THREE.SphereGeometry(i ? 0.17 : 0.12, 32, 20), i ? COBALT : TOMATO],
        ...Array.from({ length: charge }, (_, n): [THREE.BufferGeometry, string][] => {
          const x = i ? (n ? 0.06 : -0.06) : 0;
          const z = i ? 0.158 : 0.118;
          return [[new THREE.BoxGeometry(0.09, 0.022, 0.02).translate(x, 0, z), CHALK], [new THREE.BoxGeometry(0.022, 0.09, 0.02).translate(x, 0, z), CHALK]];
        }).flat(),
      ]),
    );
    stage.props.add(
      block(wide + 0.16, tall + 0.16, 0.1, paint(INK), middle, FLOOR + tall / 2, -0.52), sheet.mesh, strip.mesh, trail.mesh, ...dots,
      block((EDGE.right - 0.6) * SCALE, 0.14, 0.9, paint('#fff7e6', 0.8), ((EDGE.right + 0.6) / 2) * SCALE, FLOOR - 0.08), block((EDGE.left + 0.6) * SCALE * -1, 0.14, 0.9, paint('#fff7e6', 0.8), ((EDGE.left - 0.6) / 2) * SCALE, FLOOR - 0.08),
      block(0.42, 0.06, 0.92, paint(TOMATO), TARGET * SCALE, FLOOR - 0.02),
      prop(new THREE.CylinderGeometry(0.12, 0.17, 0.62, 40), brass, 0, FLOOR - 0.32), block(0.8, 0.36, 0.7, paint(INK), 0, 0.18),
      ...[EDGE.left + 0.6, EDGE.right - 0.6].map((x) => block(0.12, FLOOR, 0.7, paint(INK), x * SCALE, (FLOOR - 0.1) / 2)),
    );
    const at = (x: number, y: number) => ({ x: x * SCALE, y: FLOOR + y * SCALE });
    const pushes = ({ x, y, vx, vy, r }: { x: number; y: number; vx: number; vy: number; r: number }, { field, speed, kind }: typeof SHOW) => {
      const spot = at(x, y);
      const push = Math.min(1.2, PARTICLES[kind]!.charge * speed * Math.abs(field) * 0.42 + 0.18) * Math.sign(r);
      return [arrow('velocity', spot.x, spot.y, vx * (0.35 + speed * 0.07), vy * (0.35 + speed * 0.07)), ...(field ? [arrow('magnetic', spot.x, spot.y, vy * push, -vx * push)] : [])];
    };
    return {
      bounds: { left: -2.3, right: 6.3, bottom: -0.7, top: 4.8 },
      draw(state, { field, kind }) {
        sheet.draw(field.toFixed(2), (pen, w, h) => {
          pen.fillStyle = '#efe6ff';
          pen.fillRect(0, 0, w, h);
          const size = Math.abs(field) * 26;
          pen.strokeStyle = pen.fillStyle = '#5b3fc4';
          pen.lineWidth = 3;
          pen.globalAlpha = 0.25 + Math.abs(field) * 1.2;
          for (let i = 0; i < 12; i++) {
            for (let j = 0; j < 6; j++) {
              const [x, y] = [((i + 0.5) / 12) * w, ((j + 0.5) / 6) * h];
              if (!size) continue;
              if (field > 0) {
                pen.beginPath();
                pen.arc(x, y, size * 0.45 + 2, 0, Math.PI * 2);
                pen.fill();
              } else {
                const s = size * 0.5 + 3;
                pen.beginPath();
                pen.moveTo(x - s, y - s);
                pen.lineTo(x + s, y + s);
                pen.moveTo(x + s, y - s);
                pen.lineTo(x - s, y + s);
                pen.stroke();
              }
            }
          }
        });
        const { x, y } = at(state.x, state.y);
        dots.forEach((dot, i) => {
          dot.visible = i === kind;
          dot.position.set(x, y, 0);
        });
        const r = Math.abs(state.r);
        const side = Math.sign(state.r);
        const count = 60;
        trail.draw(state.gone > 0.05 ? Array.from({ length: count + 1 }, (_, i) => { const a = ((state.gone / r) * i) / count; const spot = at(side * r * (1 - Math.cos(a)), r * Math.sin(a)); return v(spot.x, spot.y); }) : []);
      },
      readouts: (_, { field, speed, kind }) => {
        const r = field ? Math.abs(bend(kind, speed, field)) : Infinity;
        return [
          { label: 'Path radius', value: r < 100 ? `${r.toFixed(1)} cm` : 'straight', amount: Math.min(1, r / 12) },
          { label: 'Magnetic force', value: `${(PARTICLES[kind]!.charge * 16 * speed * Math.abs(field)).toFixed(0)} fN`, amount: (PARTICLES[kind]!.charge * speed * Math.abs(field)) / 10 },
        ];
      },
      forces: pushes,
      views: {
        particle: (state, values) => {
          const { x, y } = at(state.x, state.y);
          return { focus: around(x + 0.3, y + 0.1, 2.3), forces: pushes(state, values) };
        },
        path: (state, values) => {
          const r = Math.min(20, Math.abs(state.r));
          const side = Math.sign(state.r);
          const center = at(side * r, 0);
          const spot = at(state.x, state.y);
          return {
            focus: { left: -1.6, right: 5.8, bottom: 0.1, top: 4.5, center: true },
            forces: [...(state.part < 1 ? pushes(state, values) : []), arrow('length', center.x, center.y + 0.04, spot.x - center.x, spot.y - center.y, 'r')],
          };
        },
      },
    };
  },
});
