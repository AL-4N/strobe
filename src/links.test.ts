import { expect, it } from 'vitest';
import { challengeLink, readChallenge } from './links.ts';
import { levels } from './levels/catalogue.ts';
import { dares } from './levels/dares.ts';
import { readNumber, said } from './ui/one-shot.ts';

const page = { origin: 'https://strobe.example', pathname: '/physics-1/two-ways-there' };

it('survives the trip through a link', () => {
  for (const challenge of [{ numbers: 42 }, { beat: 8.8 }, { beat: 0.05 }]) {
    expect(readChallenge(new URL(challengeLink(page, challenge)).search)).toMatchObject(challenge);
  }
});

it('ignores anything in a link that isn’t a plain number', () => {
  for (const search of ['', '?beat=', '?beat=<b>hi</b>', '?beat=1e9', '?beat=NaN', '?beat=-4', '?numbers=1.5', '?numbers=99999999', '?numbers=0x10', '?name=Sam']) {
    expect(readChallenge(search), search).toEqual({ numbers: undefined, beat: undefined });
  }
});

it('only dares people to do things a level has', async () => {
  const entries = new Map(Object.values(levels).map((entry) => [entry.id, entry]));
  for (const [id, dare] of Object.entries(dares)) {
    const level = await entries.get(id)!.load();
    expect(level.goals.map((goal) => goal.id), id).toContain(dare.goal);
    const control = level.controls.find((other) => other.id === dare.control);
    expect(control, id).toBeDefined();
    expect(control!.names, id).toBeUndefined();
    expect(control!.max, id).toBeGreaterThan(0);
  }
});

it('reads numbers the way people type them', () => {
  expect(['9.5', ' 9,5 ', '38°', '1,000 V', '.44 m', '−3', 'v = 4', ''].map(readNumber)).toEqual([9.5, 9.5, 38, 1000, 0.44, -3, undefined, undefined]);
  expect([said({ unit: 'm/s' }, 9.4868), said({ unit: '°' }, 37.71), said({ unit: '' }, 0.5), said({ unit: 'V' }, 1000)]).toEqual(['9.49 m/s', '37.7°', '0.5', '1000 V']);
});
