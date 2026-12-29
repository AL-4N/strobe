import { expect, test } from 'vitest';
import { problemsIn } from './check-secrets.mjs';

// Fake samples, joined at run time so this file doesn't trip the check itself.
const fill = 'a1B2c3D4'.repeat(6);
const samples = {
  'Anthropic key': 'sk-ant' + '-api03-' + fill,
  'GitHub token': 'ghp' + '_' + fill,
  'AWS key': 'AKIA' + 'A1B2C3D4E5F6G7H8',
  'Google key': 'AIza' + fill.slice(0, 35),
  'Private key': '-----BEGIN ' + 'PRIVATE KEY-----',
  'Key or password written in code': 'const api' + `Key = "${fill}"`,
  'Path from someone’s computer': '/Us' + 'ers/someone/notes.txt',
};

test.each(Object.entries(samples))('finds: %s', (name, sample) => {
  expect(problemsIn('src/example.ts', `before\n${sample}\nafter`)).toContain(name);
});

test('finds files that usually hold secrets, whatever is in them', () => {
  for (const path of ['.env', 'config/.env.local', '.dev.vars', 'server.pem']) {
    expect(problemsIn(path, '')).toEqual(['File that usually holds secrets']);
  }
});

test('leaves ordinary code alone', () => {
  expect(problemsIn('src/progress.ts', "const KEY = 'strobe:progress:v1';")).toEqual([]);
});

test('never repeats the secret in its message', () => {
  const secret = samples['Anthropic key'];
  expect(problemsIn('a.ts', secret).join()).not.toContain(secret);
});
