import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { expect, it } from 'vitest';

/** Everything the page has to fetch before it can show any text. */
function firstLoad(file: string, seen = new Set<string>()) {
  if (seen.has(file)) return seen;
  seen.add(file);
  if (!file.endsWith('.ts')) return seen;
  for (const [, what, from] of readFileSync(file, 'utf8').matchAll(/^import\s+(type\s)?[^'"]*['"]([^'"]+)['"]/gm)) {
    if (!what) firstLoad(from!.startsWith('.') ? join(dirname(file), from!) : from!, seen);
  }
  return seen;
}

it('shows the map without waiting for the 3D code', () => {
  const files = [...firstLoad('src/main.ts')];
  expect(files).toContain('src/screens/rack.ts');
  expect(files.filter((file) => file.startsWith('three') || file.startsWith('src/stage/'))).toEqual([]);
});
