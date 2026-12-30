import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Stage } from '../stage/stage.ts';
import { levels } from './catalogue.ts';
import { oneShots, question } from './one-shots.ts';
import type { Level, LevelScene, Values } from './types.ts';

beforeAll(() => {
  const pen: unknown = new Proxy({}, { get: (_, key) => (key === 'canvas' ? { width: 100, height: 100 } : key === 'measureText' ? () => ({ width: 10 }) : () => {}), set: () => true });
  Object.assign(globalThis, { document: { createElement: () => ({ width: 1, height: 1, getContext: () => pen }) } });
});

const entries = Object.values(levels).filter(({ id }) => id in oneShots);

it('only asks about levels that exist', () => {
  expect(entries.map(({ id }) => id).sort()).toEqual(Object.keys(oneShots).sort());
});

describe.each(entries.map((entry) => [entry.id, entry] as const))('%s', (id, entry) => {
  let level: Level;
  let scene: LevelScene;
  let said = '';
  beforeAll(async () => {
    level = await entry.load();
    // One scene for every run, the way a player meets it.
    scene = level.build({ props: new THREE.Group(), paper: new THREE.Color(), floor: 0 } as unknown as Stage, ({ headline }) => (said = headline));
  });

  const play = (settings: Values) => {
    said = '';
    scene.set({ ...Object.fromEntries(level.controls.map(({ id, start }) => [id, start])), ...settings });
    scene.run();
    for (let frame = 0; frame < 1000 && !said; frame++) scene.update(1 / 10);
    return said;
  };

  it('is right when worked out by hand, and wrong when not', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const { control, given, answers, text, close, setting, proved } = question(id, level.controls, seed)!;
      const right = (reply: number) => proved(reply, play({ ...given, [control.id]: setting(reply) }));
      expect(text).not.toMatch(/undefined|NaN|\d\.\d{4}/);
      for (const answer of answers) {
        // Rounding to three figures is what a careful student does.
        for (const reply of [answer, Number(answer.toPrecision(3))]) expect(right(reply), `${text} (${reply})`).toBe(true);
      }
      const off = [0.8, 1.25].map((by) => answers[0]! * by).filter((value) => value >= control.min && value <= control.max && !close(value));
      for (const reply of off) expect(right(reply), `${text} (${reply} is wrong)`).toBe(false);
    }
  }, 30_000);
});

it('gives the same question for the same number', async () => {
  const { controls } = await levels.twoWaysThere.load();
  expect(question('two-ways-there', controls, 42)!.text).toBe(question('two-ways-there', controls, 42)!.text);
  expect(new Set([1, 2, 3, 4, 5, 6].map((seed) => question('two-ways-there', controls, seed)!.text)).size).toBeGreaterThan(2);
});
