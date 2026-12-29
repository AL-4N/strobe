import { describe, expect, it } from 'vitest';
import { match } from './router.ts';

describe('match', () => {
  it('opens Physics 1 at the root', () => {
    expect(match('/')).toMatchObject({ screen: 'rack', course: { id: 'physics-1' } });
  });

  it('opens a course, with or without a trailing slash', () => {
    expect(match('/physics-2')).toMatchObject({ screen: 'rack', course: { id: 'physics-2' } });
    expect(match('/physics-2/')).toMatchObject({ screen: 'rack', course: { id: 'physics-2' } });
  });

  it('opens the same level inside different courses', () => {
    expect(match('/physics-1/two-ways-there')).toMatchObject({ screen: 'play', unit: { number: 1 } });
    expect(match('/physics-c-mechanics/two-ways-there')).toMatchObject({
      screen: 'play',
      course: { id: 'physics-c-mechanics' },
    });
  });

  it('falls back to the map for unknown addresses', () => {
    expect(match('/chemistry')).toMatchObject({ screen: 'rack', lost: true });
    expect(match('/physics-1/nope')).toMatchObject({ screen: 'rack', lost: true });
    expect(match('/physics-2/two-ways-there')).toMatchObject({ screen: 'rack', lost: true });
  });
});
