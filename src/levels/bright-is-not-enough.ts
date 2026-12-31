import * as THREE from 'three';
import { Beads, block, Board, COBALT, disc, flat, Link, table, Tag, v } from '../stage/parts.ts';
import { BRASS, INK, metal, paint, post, prop, STEEL, turned } from '../stage/props.ts';
import { arrow } from './forces.ts';
import { around, defineLevel, met } from './kit.ts';

const HC = 1240;
export const METALS = [
  { name: 'Caesium', work: 2.1, color: '#d9c06a' },
  { name: 'Sodium', work: 2.3, color: '#c3c8d2' },
  { name: 'Calcium', work: 2.9, color: '#a7a9ad' },
];
const [LAMP, HIT, CATCH] = [{ x: 0.35, y: 3.35 }, { x: 2.6, y: 0.62 }, { x: 4.75, y: 2.55 }];
const FLY = 5.2;
const TIME = 4;
const SHOW = { wavelength: 400, brightness: 4, metal: 1 };

/** Energy of one photon in electronvolts, and what is left over once an electron is out. */
export const photon = (wavelength: number) => HC / wavelength;
export const leftOver = (wavelength: number, metal: number) => photon(wavelength) - METALS[metal]!.work;

/** Roughly how a wavelength looks. Ultraviolet is invisible, so it gets a pale violet. */
export function hue(wavelength: number) {
  const stops: [number, string][] = [[300, '#b9a5ff'], [380, '#9a5cff'], [440, '#3f55ff'], [490, '#12b5d8'], [530, '#22b455'], [580, '#f2c81d'], [620, '#f5822a'], [700, '#df2b2b']];
  const i = Math.max(1, stops.findIndex(([at]) => wavelength <= at));
  const [[a, from], [b, to]] = [stops[i - 1]!, stops[i]!];
  return `#${new THREE.Color(from).lerp(new THREE.Color(to), (wavelength - a) / (b - a)).getHexString()}`;
}

export default defineLevel({
  id: 'bright-is-not-enough',
  title: 'Bright is not enough',
  brief: 'Shine a lamp on bare metal and try to knock electrons loose. You choose the color, the brightness and the metal.',
  verb: 'Shine',
  overlayLabel: 'Light and electrons',
  controls: {
    wavelength: { label: 'Wavelength', symbol: 'λ', unit: 'nm', min: 300, max: 700, step: 5, start: 650 },
    brightness: { label: 'Brightness', symbol: '', unit: '', min: 1, max: 10, step: 1, start: 5 },
    metal: { label: 'Metal', symbol: '', unit: '', min: 0, max: 2, step: 1, start: 1, names: METALS.map(({ name }) => name) },
  },
  goals: [
    { id: 'free', text: 'Knock electrons out of the metal' },
    { id: 'dim', text: 'Do it with the lamp at its dimmest' },
    { id: 'fast', text: 'Send them off with at least 1 eV each' },
  ],
  steps: {
    default: [
      {
        title: 'Light arrives in packets',
        text: 'Light comes as photons. Each one carries a set amount of energy that depends only on its color. Shorter waves carry more.',
        sheet: ['photon', 'lightWave'],
        math: 'E = {hc}/λ',
        view: 'beam',
        values: SHOW,
        at: 0.6,
        ask: {
          question: 'Red light frees no electrons from sodium. You make the lamp ten times brighter. What happens?',
          choices: ['A few come out', 'Ten times as many come out', 'Still nothing'],
          right: 2,
          because: 'Brighter means more photons, not stronger ones. Each one is still too weak.',
        },
      },
      {
        title: 'One photon, one electron',
        text: 'A photon gives all its energy to a single electron. Getting out of sodium costs 2.3 eV. Below that the electron stays put.',
        math: ['hf > φ', 'φ = 2.3  "eV"'],
        view: 'plate',
        values: SHOW,
        at: 0.6,
      },
      {
        title: 'The change is speed',
        text: 'Whatever is left after paying to get out becomes the electron’s motion. A bluer lamp gives faster electrons.',
        sheet: ['photoelectric'],
        math: 'K = {hc}/λ - φ',
        view: 'graph',
        values: SHOW,
        at: 1,
      },
      {
        title: 'Brighter means more, not faster',
        text: 'Now the lamp is at full. More photons land each second, so more electrons leave, but each one goes exactly as fast as before.',
        math: '"photons per second"  = P/{hf}',
        view: 'beam',
        values: { ...SHOW, brightness: 10 },
        at: 0.8,
        scrub: 'Move the clock',
      },
    ],
  },
  plan({ wavelength, brightness, metal }) {
    const extra = leftOver(wavelength, metal);
    const free = extra > 0;
    return {
      time: TIME,
      at: (t) => ({ t }),
      sounds: [{ at: 0, play: 'click' }, ...(free ? [1.2, 2, 2.8].map((at) => ({ at, play: 'ping' as const, pitch: 700 + 400 * extra, loud: 0.4 })) : [])],
      result: {
        headline: free ? `Electrons fly off with ${extra.toFixed(2)} eV each` : `Nothing. Each photon is ${(-extra).toFixed(2)} eV too weak`,
        met: met({ free, dim: free && brightness === 1, fast: extra >= 1 }),
      },
    };
  },
  rig(stage) {
    table(stage, -0.9, 9.4, { light: 8.9, height: 3.9 });
    const lamp = new THREE.Group();
    lamp.position.set(LAMP.x, LAMP.y, 0);
    lamp.rotation.z = Math.atan2(HIT.y - LAMP.y, HIT.x - LAMP.x) + Math.PI / 2;
    const shade = turned([[0.09, 0.5], [0.15, 0.46], [0.2, 0.2], [0.44, -0.18], [0.46, -0.18], [0.24, 0.24], [0.17, 0.52], [0, 0.54]], paint(INK));
    (shade.material as THREE.Material).side = THREE.DoubleSide;
    const glowing = new THREE.MeshBasicMaterial();
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 20), glowing);
    bulb.position.y = -0.04;
    lamp.add(shade, bulb);
    const beam = new Link(1, flat('#ffffff', 0.16));
    beam.mesh.castShadow = beam.mesh.receiveShadow = false;
    const plates = METALS.map(({ color }) => block(1.5, 0.16, 1.2, metal(color, 0.3), HIT.x, HIT.y - 0.12));
    const name = new Tag(0.28, { wide: 4 }).at(HIT.x, 0.24, 0.72);
    const ring = prop(new THREE.TorusGeometry(0.42, 0.05, 18, 64), metal(BRASS), CATCH.x, CATCH.y);
    ring.rotation.y = Math.PI / 2 - 0.6;
    ring.rotation.z = 0.5;
    const photons = new Beads(60, 0.075, flat('#ffffff'));
    const electrons = new Beads(60, 0.065, paint(COBALT));
    const board = new Board({ at: [7.3, 2.35], size: [3.4, 3.3], x: { from: 0, to: 3, label: '' }, y: { from: 0, to: 4.5, label: 'energy (eV)', every: 1 } });
    stage.props.add(
      lamp, post(LAMP.x - 0.35, 0, 0, LAMP.y + 0.3, 0.045, metal(STEEL)), disc(0.34, 0.07, paint(INK), LAMP.x - 0.35, 0.035), beam.mesh, ...plates, block(1.1, 0.42, 0.9, paint(INK), HIT.x, 0.21), name.mesh,
      ring, post(CATCH.x, 0, 0, CATCH.y - 0.4, 0.045, metal(BRASS)), disc(0.3, 0.07, paint(INK), CATCH.x, 0.035), photons.mesh, electrons.mesh, board.group,
    );
    const reach = Math.hypot(HIT.x - LAMP.x, HIT.y - LAMP.y);
    const toward = v((HIT.x - LAMP.x) / reach, (HIT.y - LAMP.y) / reach);
    const away = Math.hypot(CATCH.x - HIT.x, CATCH.y - HIT.y);
    const out = v((CATCH.x - HIT.x) / away, (CATCH.y - HIT.y) / away);
    const speed = (extra: number) => 0.9 + 1.7 * Math.sqrt(Math.max(0, extra));
    const arrows = ({ wavelength, metal }: typeof SHOW) => {
      const extra = leftOver(wavelength, metal);
      const long = photon(wavelength) * 0.32;
      return [
        arrow('ray', HIT.x - toward.x * (long + 0.1), HIT.y - toward.y * (long + 0.1), toward.x * long, toward.y * long, 'hf'),
        ...(extra > 0 ? [arrow('velocity', HIT.x + out.x * 0.12, HIT.y + out.y * 0.12, out.x * speed(extra) * 0.45, out.y * speed(extra) * 0.45)] : []),
      ];
    };
    return {
      bounds: { left: -0.7, right: 9.2, bottom: -0.7, top: 4.5 },
      draw({ t }, { wavelength, brightness, metal }) {
        const color = hue(wavelength);
        const on = t > 0;
        glowing.color.set(on ? color : '#8a87a8');
        beam.mesh.visible = on;
        (beam.mesh.material as THREE.MeshBasicMaterial).color.set(color);
        (beam.mesh.material as THREE.MeshBasicMaterial).opacity = 0.06 + brightness * 0.022;
        beam.set(v(LAMP.x + toward.x * 0.2, LAMP.y + toward.y * 0.2), v(HIT.x - toward.x * 0.12, HIT.y - toward.y * 0.12));
        beam.mesh.scale.x = beam.mesh.scale.z = 0.3;
        (photons.mesh.material as THREE.MeshBasicMaterial).color.set(color);
        plates.forEach((plate, i) => (plate.visible = i === metal));
        name.text = METALS[metal]!.name;
        const extra = leftOver(wavelength, metal);
        const gap = 1 / (brightness * 1.3);
        for (let i = 0; i < 60; i++) {
          const age = t - i * gap;
          const spread = v(-toward.y, toward.x).multiplyScalar(((i * 0.618) % 1) * 0.4 - 0.2);
          const deep = ((i * 0.382) % 1) * 0.4 - 0.2;
          const gone = 0.25 + age * FLY;
          if (age > 0 && gone < reach) photons.put(i, LAMP.x + toward.x * gone + spread.x, LAMP.y + toward.y * gone + spread.y, deep, 1);
          else photons.put(i);
          const free = age - (reach - 0.25) / FLY;
          const far = free * speed(extra);
          if (extra > 0 && free > 0 && far < away) electrons.put(i, HIT.x + out.x * far + spread.x * (1 - far / away / 2), HIT.y + out.y * far + spread.y * (1 - far / away / 2), deep, 1);
          else electrons.put(i);
        }
        board.draw((plot) => {
          const have = photon(wavelength);
          const need = METALS[metal]!.work;
          plot.area([[0.35, have], [1.25, have]], color);
          plot.curve([[0, need], [3, need]], INK, { dash: true, width: 7 });
          plot.text('to get out', 2.15, need - 0.24);
          plot.text('photon', 0.8, 0.28, '#ffffff');
          if (extra > 0) {
            plot.area([[1.75, need], [2.55, need], [2.55, have], [1.75, have]], COBALT, true);
            plot.text('left over', 2.15, have + 0.24, COBALT);
          }
        });
      },
      readouts: (_, { wavelength, brightness, metal }) => {
        const extra = leftOver(wavelength, metal);
        return [
          { label: 'Each photon', value: `${photon(wavelength).toFixed(2)} eV`, amount: photon(wavelength) / 4.2 },
          { label: 'Electrons', value: extra > 0 ? `${brightness} at a time` : 'none', amount: extra > 0 ? brightness / 10 : 0 },
        ];
      },
      forces: (_, values) => arrows(values),
      views: {
        beam: (_, values) => ({ focus: { left: -0.4, right: 5.3, bottom: 0, top: 4, center: true }, forces: arrows(values) }),
        plate: (_, values) => ({ focus: around(HIT.x, HIT.y + 0.5, 2.4), forces: arrows(values) }),
        graph: () => ({ focus: board.frame, forces: [] }),
      },
    };
  },
});
