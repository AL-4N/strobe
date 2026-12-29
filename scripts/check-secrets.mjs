// Fails if a key, password file or personal path is about to be shared.
// Looks at every file git tracks or would add, plus the built site in dist/.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const CONTENT = [
  ['Anthropic key', /sk-ant-[\w-]{16,}/],
  ['OpenAI-style key', /\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}/],
  ['GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,})/],
  ['AWS key', /\bAKIA[0-9A-Z]{16}\b/],
  ['Google key', /\bAIza[\w-]{35}/],
  ['Slack token', /\bxox[abprs]-[\w-]{10,}/],
  ['Private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['Signed login token', /\beyJ[\w-]{16,}\.eyJ[\w-]{16,}\./],
  [
    'Key or password written in code',
    /(?:api[_-]?key|api[_-]?token|secret|password|access[_-]?token)["']?\s*[:=]\s*["'][^"'\s]{12,}["']/i,
  ],
  ['Path from someone’s computer', /(?:\/Users\/|\/home\/|C:\\Users\\)[\w.-]+/],
];
const FILE_NAME = /^(?:\.env.*|\.dev\.vars.*|\.npmrc|.*\.(?:pem|key|p12)|\.credentials\.json)$/;

/** Names of the problems in one file. Never returns the secret itself, so logs stay clean. */
export function problemsIn(path, text) {
  const found = CONTENT.filter(([, pattern]) => pattern.test(text)).map(([name]) => name);
  if (FILE_NAME.test(basename(path))) found.unshift('File that usually holds secrets');
  return found;
}

function filesToCheck() {
  const inGit = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    encoding: 'utf8',
  });
  const built = existsSync('dist')
    ? readdirSync('dist', { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name))
    : [];
  return [...inGit.split('\0').filter((path) => path && existsSync(path)), ...built];
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const files = filesToCheck();
  const bad = files.flatMap((path) => problemsIn(path, readFileSync(path, 'latin1')).map((name) => `${path}: ${name}`));
  if (bad.length) {
    console.error(`Stopped. Something private may be about to be shared:\n  ${bad.join('\n  ')}`);
    process.exit(1);
  }
  console.log(`No keys or private details in ${files.length} files.`);
}
