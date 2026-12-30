/**
 * Which goals have been met, kept in this browser only. Nothing is sent
 * anywhere. To add accounts later, swap the two functions that touch storage.
 */
const KEY = 'strobe:progress:v1';

type Progress = Record<string, string[]>;

function read(): Progress {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? (saved as Progress) : {};
  } catch {
    return {}; // Storage blocked or unreadable: play on without saving.
  }
}

function write(progress: Progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // Private windows and full disks. Progress lasts until the page closes.
  }
}

const progress = read();

export function goalsMet(levelId: string): ReadonlySet<string> {
  const met = progress[levelId];
  return new Set(Array.isArray(met) ? met : []);
}

export function recordGoals(levelId: string, goals: string[]) {
  progress[levelId] = [...new Set([...goalsMet(levelId), ...goals])];
  write(progress);
}

/** Nobody has met a goal in this browser yet. */
export const isNew = () => Object.values(progress).every((met) => !Array.isArray(met) || !met.length);

const HINTED = 'strobe:hinted:v1';

/** Whether to show the hints for a first level. */
export function wantsHints() {
  try {
    return isNew() && !localStorage.getItem(HINTED);
  } catch {
    return false; // It would come back on every level if it can't be remembered.
  }
}

export function hintsDone() {
  try {
    localStorage.setItem(HINTED, 'yes');
  } catch {
    // They'll see the hints once more.
  }
}
