import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { overlaps, poseOf, type Pose } from '../stage/copies.ts';
import type { Stage } from '../stage/stage.ts';
import { toMathML } from '../ui/math.ts';
import { courses } from '../courses/index.ts';
import { levels } from './catalogue.ts';
import type { PlannedLevel } from './kit.ts';
import { printed, sheet } from './sheet.ts';
import type { Cue, Level, Look, Result, Step, Values } from './types.ts';

/** Props paint labels on canvases. There's no page here, so give them one that ignores everything. */
beforeAll(() => {
  const pen: unknown = new Proxy({}, { get: (_, key) => (key === 'canvas' ? { width: 100, height: 100 } : key === 'measureText' ? () => ({ width: 10 }) : () => {}), set: () => true });
  Object.assign(globalThis, { document: { createElement: () => ({ width: 1, height: 1, getContext: () => pen }) } });
});

const fakeStage = () => ({ props: new THREE.Group(), paper: new THREE.Color('#ffffff'), floor: 0 }) as unknown as Stage;
const starts = (level: Level): Values => Object.fromEntries(level.controls.map(({ id, start }) => [id, start]));
const planned = (level: Level): level is PlannedLevel => 'plan' in level;

/**
 * Every setting the sliders can reach, once each. They come in a scattered order
 * rather than one slider at a time, so a search that can stop early soon does.
 */
function* settings(level: Level): Generator<Values> {
  const total = level.controls.reduce((product, { min, max, step }) => product * (Math.round((max - min) / step) + 1), 1);
  const shared = (a: number, b: number): number => (b ? shared(b, a % b) : a);
  let stride = Math.max(1, Math.round(total * 0.618));
  while (shared(stride, total) !== 1) stride++;
  for (let i = 0, n = 0; i < total; i++, n = (n + stride) % total) {
    let rest = n;
    const values: Values = {};
    for (const { id, min, max, step } of level.controls) {
      const stops = Math.round((max - min) / step) + 1;
      values[id] = Math.round((min + (rest % stops) * step) / step) * step;
      rest = Math.floor(rest / stops);
    }
    yield values;
  }
}

/** Every strobe copy on screen, sorted by the object it copies. */
function copiesIn(props: THREE.Group) {
  const found = new Map<string, Pose[]>();
  props.traverse((mesh) => {
    if (!(mesh instanceof THREE.InstancedMesh) || mesh.name !== 'copies') return;
    const poses = found.get(mesh.userData.of) ?? [];
    for (let i = 0; i < mesh.count; i++) {
      const matrix = new THREE.Matrix4();
      mesh.getMatrixAt(i, matrix);
      if (matrix.getMaxScaleOnAxis() > 0) poses.push(poseOf(mesh, matrix));
    }
    found.set(mesh.userData.of, poses);
  });
  return [...found.values()];
}

const finite = ({ focus, forces }: Look) => [focus.left, focus.right, focus.bottom, focus.top, ...forces.flatMap(({ x, y, by }) => [x, y, ...by])].every(Number.isFinite);

/** Equations that would come out wrong on screen. */
function neat(math: string) {
  expect(toMathML(math)).not.toContain('undefined');
  // Roots are written sqrt{...}, a derivative as {dv}/{dt}, and whole words need room around them.
  // A fraction takes in only the one thing on each side of the slash, so `t/RC` would leave the C outside.
  const plain = math.replace(/_"[^"]*"/g, '');
  expect(plain).not.toMatch(/√|d\p{L}\/d\p{L}|\/\p{L}\p{L}|[^ ] ?"[^"]{2,}"|"[^"]{2,}" ?[^ ]/u);
  expect((math.match(/\{/g) ?? []).length, math).toBe((math.match(/\}/g) ?? []).length);
}

it('prints the equation sheets neatly', () => {
  for (const formula of Object.values(sheet)) for (const math of Object.values(formula)) neat(math);
});

it('only says a formula is on the sheet where it is', async () => {
  for (const { id, units } of courses) {
    for (const entry of units.flatMap(({ levels }) => levels)) {
      if (!entry.playable) continue;
      const { steps } = await entry.load();
      const shown = (steps[id] ?? steps.default).flatMap((step) => step.sheet ?? []);
      expect(shown.length, `${id}/${entry.id} starts from the sheet somewhere`).toBeGreaterThan(0);
      for (const name of shown) expect(printed(name, id), `${name} on the ${id} sheet, used in ${entry.id}`).toBeDefined();
    }
  }
});

describe.each(Object.values(levels).map((entry) => [entry.id, entry] as const))('%s', (_, entry) => {
  let level: Level;
  beforeAll(async () => {
    level = await entry.load();
  });

  it('matches its catalogue entry', () => {
    expect([level.id, level.title, level.goals.length]).toEqual([entry.id, entry.title, entry.goals]);
    for (const { min, max, step, start, names } of level.controls) {
      expect(start).toBeGreaterThanOrEqual(min);
      expect(start).toBeLessThanOrEqual(max);
      expect(Math.abs((start - min) / step - Math.round((start - min) / step))).toBeLessThan(1e-6);
      if (names) expect(names).toHaveLength((max - min) / step + 1);
    }
  });

  it('starts unsolved, and every goal can be reached with the sliders', () => {
    if (!planned(level)) return;
    expect(level.plan(starts(level)).result.met).toEqual([]);
    const wanted = new Set(level.goals.map(({ id }) => id));
    const known = new Set(wanted);
    for (const values of settings(level)) {
      if (!wanted.size) break;
      for (const id of level.plan(values).result.met) {
        expect(known).toContain(id);
        wanted.delete(id);
      }
    }
    expect([...wanted]).toEqual([]);
  }, 30_000);

  it('plays to the end and says what happened', () => {
    const results: Result[] = [];
    const stage = fakeStage();
    let heard: Cue[] = [];
    const scene = level.build(stage, (result) => results.push(result), (cue) => heard.push(cue));
    scene.overlay(true);
    for (const pick of ['start', 'min', 'max'] as const) {
      const values = Object.fromEntries(level.controls.map((control) => [control.id, control[pick]]));
      heard = [];
      scene.set(values);
      scene.run();
      let frames = 0;
      while (scene.update(1 / 30) && frames < 1500) frames++;
      expect(frames, `${pick}: ends within 50 seconds`).toBeLessThan(1500);
      expect(results.at(-1)!.headline).toMatch(/\S/);
      expect(results.at(-1)!.headline).not.toMatch(/NaN|Infinity|undefined/);
      for (const { value, amount } of scene.readouts()) {
        expect(value).not.toMatch(/NaN|Infinity|undefined/);
        expect(Number.isFinite(amount)).toBe(true);
      }
      expect(Object.values(scene.drag({ x: 1, y: 1 })).every(Number.isFinite)).toBe(true);
      expect(heard.length, `${pick}: can be heard`).toBeGreaterThan(0);
      expect(heard.length, `${pick}: isn't a racket`).toBeLessThan(45);
      if (planned(level)) expect(heard, 'every sound falls inside the run').toHaveLength(level.plan(values).sounds!.length);
      for (const { at, loud = 1, pitch = 440, last = 0 } of heard) {
        expect([at >= 0, loud >= 0, loud <= 1.2, pitch >= 40, pitch <= 4000, last >= 0, last < 30], JSON.stringify({ at, loud, pitch, last })).not.toContain(false);
      }
      // Runs follow one another here, so this also catches a new run piling onto the last one.
      for (const poses of copiesIn(stage.props)) {
        const merged = poses.flatMap((pose, i) => poses.slice(i + 1).filter((other) => overlaps(pose, other)));
        expect(merged.length, `${pick}: copies that run into each other`).toBe(0);
      }
    }
    expect(results).toHaveLength(3);
  });

  it('explains itself one close-up at a time', () => {
    const scene = level.build(fakeStage(), () => {});
    for (const steps of Object.values(level.steps) as Step[][]) {
      expect(steps.length).toBeGreaterThanOrEqual(3);
      expect(steps.some(({ ask }) => ask), 'asks for one guess').toBe(true);
      expect(new Set(steps.map(({ view }) => view)).size, 'moves the camera').toBeGreaterThan(1);
      let arrows = 0;
      for (const step of steps) {
        const values = { ...starts(level), ...step.values };
        expect(Object.keys(values), 'only real controls').toHaveLength(level.controls.length);
        scene.set(values);
        const pause = typeof step.at === 'string' ? scene.moment!(step.at) : (step.at ?? 0);
        for (const at of [0, pause, 1]) {
          const look = scene.look(step.view, at);
          expect(finite(look), `${step.title} at ${at}`).toBe(true);
          expect(look.focus.right).toBeGreaterThan(look.focus.left);
          expect(look.focus.top).toBeGreaterThan(look.focus.bottom);
          arrows += look.forces.length;
        }
        for (const math of [step.math ?? []].flat()) neat(math);
        expect((step.text.match(/\*/g) ?? []).length % 2, `paired asterisks in "${step.title}"`).toBe(0);
        if (step.ask) expect(step.ask.choices[step.ask.right]).toBeDefined();
      }
      expect(arrows, 'draws at least one arrow').toBeGreaterThan(0);
    }
  });
});
