import * as THREE from 'three';
import { Beads, block, COBALT, COPPER, Dial, Sheet, table, Tag, Trace, v } from '../stage/parts.ts';
import { BRASS, INK, metal, paint, post } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met, near } from './kit.ts';

/** Field already in the room, pointing out of the board, in microtesla. */
const ROOM = 20;
const CENTER = { x: 0.6, y: 2.35 };
/** Scene metres per centimetre. */
const SCALE = 0.19;
const SHOW = { current: -3.2, radius: 5, angle: 180 };

/** Field at the center of an arc, in microtesla. Current in amps, radius in centimetres, angle in degrees. */
export const arcField = (current: number, radius: number, angle: number) => (10 * current * ((angle * Math.PI) / 180)) / radius;

export default defineLevel({
  id: 'bend-the-wire',
  title: 'Bend the wire',
  brief: 'The room has a 20 µT field pointing out at you. Bend a wire and pick a current that cancels it at the red dot.',
  verb: 'Switch on',
  overlayLabel: 'Current arrows',
  controls: {
    current: { label: 'Current', symbol: 'I', unit: 'A', min: -6, max: 6, step: 0.1, start: 2 },
    radius: { label: 'Radius', symbol: 'R', unit: 'cm', min: 2, max: 10, step: 0.5, start: 6 },
    angle: { label: 'Arc', symbol: 'φ', unit: '°', min: 90, max: 360, step: 30, start: 180 },
  },
  goals: [
    { id: 'cancel', text: 'Cancel the field at the dot' },
    { id: 'half', text: 'Cancel it with half a loop or less' },
    { id: 'double', text: 'Double it to 40 µT instead' },
  ],
  steps: {
    default: [
      {
        title: 'Every bit of wire counts',
        text: 'Each short piece of the arc adds a little field at the center. All the pieces are the same distance away and square to that line, so they all add the same way.',
        sheet: ['biotSavart'],
        math: 'dB = {μ_0 I dl}/{4πR^2}',
        view: 'arc',
        values: SHOW,
        at: 1,
        ask: {
          question: 'The two straight leads point right at the center. How much field do they make there?',
          choices: ['As much as the arc', 'A little', 'None'],
          right: 2,
          because: 'The field from a bit of wire depends on how square it is to the line toward you. Seen end-on, it gives nothing.',
        },
      },
      {
        title: 'Add up the arc',
        text: 'The pieces all give the same amount, so the integral is just the length of the arc, *Rφ*, with *φ* in radians. One *R* cancels.',
        math: ['∫ dl = Rφ', 'B = {μ_0 I φ}/{4πR}'],
        view: 'arc',
        values: SHOW,
        at: 1,
        scrub: 'Turn up the current',
      },
      {
        title: 'Which way it points',
        text: 'Curl your right hand’s fingers along the current. Your thumb shows the field at the center. Clockwise current makes a field into the board, against the room’s.',
        view: 'gauge',
        values: SHOW,
        at: 1,
      },
      {
        title: 'Half the wire, twice the current',
        text: 'A half loop makes half the field of a full one. Make up for it with twice the current, or with half the radius.',
        math: 'B_"loop" = {μ_0 I}/{2R}',
        view: 'whole',
        values: { current: -1.6, radius: 5, angle: 360 },
        at: 1,
      },
    ],
  },
  plan({ current, radius, angle }) {
    const total = ROOM + arcField(current, radius, angle);
    const cancel = Math.abs(total) <= 0.35;
    return {
      time: 2,
      at: (t) => {
        const on = THREE.MathUtils.smoothstep(t, 0, 1.3);
        return { on, total: ROOM + arcField(current, radius, angle) * on, gone: Math.max(0, t - 0.3) };
      },
      sounds: [{ at: 0, play: 'click' }, { at: 0.05, play: 'hum', pitch: 110, last: 1.9, loud: Math.abs(current) / 6 }],
      result: {
        headline: cancel ? 'Cancelled: nothing left at the dot' : `${Math.abs(total).toFixed(1)} µT left, pointing ${total > 0 ? 'out at you' : 'into the board'}`,
        met: met({ cancel, half: cancel && angle <= 180, double: near(total, 2 * ROOM, 0.7) }),
      },
    };
  },
  rig(stage) {
    table(stage, -3.3, 6.8, { light: 6.2, height: 3.3 });
    const sheet = new Sheet(5.4, 4.3, 120);
    sheet.mesh.position.set(CENTER.x, CENTER.y, -0.2);
    const wire = new Trace(0.05, metal(COPPER));
    wire.mesh.castShadow = true;
    const flow = new Beads(40, 0.045, paint(COBALT));
    const dial = new Dial(0.95, [[0, '−40'], [0.25, '−20'], [0.5, '0'], [0.75, '20'], [1, '40']], { title: 'µT', sweep: Math.PI * 1.4, from: Math.PI * 1.2, target: [0.485, 0.515] }).at(5.1, 2.6, -0.1);
    const label = new Tag(0.3, { wide: 4 }).at(5.1, 1.2, 0.1);
    stage.props.add(
      block(5.56, 4.46, 0.1, paint(INK), CENTER.x, CENTER.y, -0.27), ...[-1.2, 2.4].map((x) => block(0.3, 0.14, 1, paint(INK), x, 0.07, -0.2)), sheet.mesh, wire.mesh, flow.mesh, dial.group, label.mesh, post(5.1, -0.2, 0, 1.6, 0.05, metal(BRASS)), block(0.7, 0.1, 0.6, paint(INK), 5.1, 0.05, -0.2),
    );
    /** Angles run counterclockwise from the lower gap, so the leads leave downward. */
    const arc = (radius: number, angle: number) => {
      const r = radius * SCALE;
      const total = Math.min(angle, 352) * (Math.PI / 180);
      const from = -Math.PI / 2 + (Math.PI * 2 - total) / 2;
      const spot = (a: number, reach = r) => v(CENTER.x + Math.cos(a) * reach, CENTER.y + Math.sin(a) * reach);
      const steps = 72;
      const curve = Array.from({ length: steps + 1 }, (_, i) => spot(from + (total * i) / steps));
      const far = Math.max(r + 0.5, 2.5);
      return { points: [spot(from, far), ...curve, spot(from + total, far)], spot, from, total, r };
    };
    const flowing = (on: number, { current, radius, angle }: typeof SHOW) => {
      const { spot, from, total } = arc(radius, angle);
      const way = Math.sign(current);
      const long = (0.25 + Math.abs(current) * 0.11) * on;
      if (!way || long < 0.05) return [];
      return [0.2, 0.5, 0.8].map((part, i) => {
        const a = from + total * part;
        const at = spot(a);
        return arrow('current', at.x, at.y, -Math.sin(a) * way * long, Math.cos(a) * way * long, i === 1 ? 'I' : '');
      });
    };
    const radii = ({ radius, angle }: typeof SHOW) => {
      const { from, total, spot } = arc(radius, angle);
      const at = spot(from + total * 0.35);
      return arrow('length', CENTER.x, CENTER.y, at.x - CENTER.x, at.y - CENTER.y, 'R');
    };
    const all = { left: -3.1, right: 6.6, bottom: -0.65, top: 4.9 };
    return {
      bounds: all,
      draw({ on, total, gone }, { current, radius, angle }) {
        sheet.draw(total.toFixed(1), (pen, w, h) => {
          pen.fillStyle = '#efe6ff';
          pen.fillRect(0, 0, w, h);
          pen.fillStyle = '#b8a6ec';
          for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) {
            pen.beginPath();
            pen.arc(((i + 0.5) / 9) * w, ((j + 0.5) / 7) * h, 5, 0, Math.PI * 2);
            pen.fill();
          }
          const [x, y] = [w / 2, h / 2];
          pen.fillStyle = '#ffffff';
          pen.strokeStyle = '#c0341c';
          pen.lineWidth = 7;
          pen.beginPath();
          pen.arc(x, y, 34, 0, Math.PI * 2);
          pen.fill();
          pen.stroke();
          // A dot for a field pointing out, a cross for one pointing in, sized by what's left.
          const size = Math.min(1, Math.abs(total) / 40);
          pen.fillStyle = '#c0341c';
          if (Math.abs(total) < 0.36) return;
          if (total > 0) {
            pen.beginPath();
            pen.arc(x, y, 4 + 18 * size, 0, Math.PI * 2);
            pen.fill();
          } else {
            const s = 7 + 14 * size;
            pen.beginPath();
            pen.moveTo(x - s, y - s);
            pen.lineTo(x + s, y + s);
            pen.moveTo(x + s, y - s);
            pen.lineTo(x - s, y + s);
            pen.stroke();
          }
        });
        const { points } = arc(radius, angle);
        wire.draw(points);
        const lengths = points.slice(1).map((point, i) => point.distanceTo(points[i]!));
        const whole = lengths.reduce((sum, one) => sum + one, 0);
        for (let i = 0; i < 40; i++) {
          let left = ((((i / 40) * whole + gone * current * 0.35) % whole) + whole) % whole;
          let n = 0;
          while (n < lengths.length - 1 && left > lengths[n]!) left -= lengths[n++]!;
          const { x, y } = points[n]!.clone().lerp(points[n + 1]!, left / lengths[n]!);
          flow.put(i, x, y, 0.06, on > 0 ? 1 : 0);
        }
        dial.set(Math.min(1.03, Math.max(-0.03, (total + 40) / 80)));
        label.text = `${total.toFixed(1).replace('-', '−')} µT`;
      },
      readouts: ({ on, total }, { current, radius, angle }) => [
        { label: 'From the wire', value: `${(arcField(current, radius, angle) * on).toFixed(1).replace('-', '−')} µT`, amount: (arcField(current, radius, angle) * on) / 60, signed: true },
        { label: 'At the dot', value: `${total.toFixed(1).replace('-', '−')} µT`, amount: total / 60, signed: true },
      ],
      forces: ({ on }, values) => flowing(on, values),
      drag: ({ x, y }) => ({ radius: Math.hypot(x - CENTER.x, y - CENTER.y) / SCALE }),
      views: {
        arc: ({ on }, values) => ({ focus: around(CENTER.x, CENTER.y + 0.2, 3.5), forces: [...flowing(on, values), radii(values)] }),
        gauge: ({ on }, values) => ({ focus: { left: -1.2, right: 6.3, bottom: 0.6, top: 4.6, center: true }, forces: flowing(on, values) }),
        whole: ({ on }, values) => ({ focus: { ...all, bottom: -0.1, center: true }, forces: flowing(on, values) }),
      },
    };
  },
});
