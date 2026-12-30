import { courses } from '../courses/index.ts';
import type { Course, Unit } from '../courses/types.ts';
import type { LevelEntry } from '../levels/catalogue.ts';
import type { Screen } from '../main.ts';
import { goalsMet } from '../progress.ts';
import { levelPath, rackPath, type Route } from '../router.ts';
import { papers } from '../styles/papers.ts';
import { h } from '../ui/dom.ts';

/** The course map: one roll of paper per unit, pulled down as far as the unit is worth. */
export function rackScreen({ course, lost }: Extract<Route, { screen: 'rack' }>): Screen {
  const all = course.units.flatMap((unit) => unit.levels);
  const ready = all.filter((level) => level.playable).length;
  // Someone new to a course needs somewhere to begin.
  const first = all.every((level) => !level.playable || !goalsMet(level.id).size) ? all.find((level) => level.playable) : undefined;

  const root = h(
    'main',
    { class: 'rack', 'data-wound': true },
    h(
      'header',
      { class: 'rack-top' },
      h('a', { class: 'wordmark', href: '/' }, 'Strobe'),
      h('nav', { class: 'courses', 'aria-label': 'Courses' }, ...courses.map((other) => courseLink(other, course))),
    ),
    h('h1', { class: 'sr-only', tabindex: -1 }, course.official),
    lost && h('p', { class: 'lost', role: 'status' }, 'There’s no level at that address. Pick one from the rack.'),
    h(
      'div',
      { class: 'rail', tabindex: 0, role: 'group', 'aria-label': 'Units' },
      h('ol', { class: 'strips' }, ...course.units.map((unit, index) => strip(course, unit, index, first))),
    ),
    h(
      'footer',
      { class: 'rack-foot' },
      h('p', {}, 'Longer paper means a bigger share of the exam.'),
      h('p', {}, ready === all.length ? `${ready} levels. Each circle is a goal, and it fills in when you meet it.` : `${ready} of ${all.length} levels are ready to play.`),
    ),
  );
  let left = false;
  let close: (() => void) | undefined;

  /**
   * The page works without WebGL: the CSS draws flat rolls of paper. When the 3D
   * set is ready it takes over. On a slow connection the paper unrolls flat first
   * rather than keeping anyone waiting.
   */
  async function enter() {
    const patience = setTimeout(() => root.removeAttribute('data-wound'), 1200);
    try {
      const { openRack } = await import('../stage/rack-scene.ts');
      if (left) return;
      const items = [...root.querySelectorAll<HTMLElement>('.strip')];
      const specs = course.units.map((unit, i) => ({ element: items[i]!, paper: unit.paper, toy: unit.toy }));
      close = openRack(root, specs, { unroll: root.hasAttribute('data-wound') });
      root.setAttribute('data-studio', '');
    } catch (error) {
      console.warn('Showing the flat map, because the 3D one could not start.', error);
    } finally {
      clearTimeout(patience);
      root.removeAttribute('data-wound');
    }
  }

  return {
    root,
    title: `${course.name} | Strobe`,
    enter: () => void enter(),
    leave() {
      left = true;
      close?.();
    },
  };
}

function courseLink(course: Course, current: Course) {
  return h('a', { href: rackPath(course), 'aria-current': course === current && 'page' }, course.name);
}

function strip(course: Course, unit: Unit, index: number, first: LevelEntry | undefined) {
  const [low, high] = unit.weight;
  const paper = papers[unit.paper];
  return h(
    'li',
    {
      class: 'strip',
      'data-ink': paper.ink,
      'data-open': unit.levels.some((level) => level.playable),
      style: { '--paper': paper.color, '--share': (low + high) / 2, '--order': index },
    },
    h('div', { class: 'roll', 'aria-hidden': 'true' }),
    h(
      'div',
      { class: 'pull' },
      h(
        'section',
        { class: 'paper', 'aria-label': `Unit ${unit.number}, ${unit.official}` },
        h('h2', {}, unit.name),
        h('p', { class: 'share' }, `${low} to ${high}%`, h('span', { class: 'sr-only' }, ' of the multiple-choice score')),
        h('ul', {}, ...unit.levels.map((level) => levelItem(course, level, level === first))),
      ),
    ),
  );
}

function levelItem(course: Course, level: LevelEntry, first: boolean) {
  if (!level.playable) {
    return h('li', { class: 'planned' }, level.title, h('span', { class: 'sr-only' }, ' (not built yet)'));
  }
  const met = goalsMet(level.id).size;
  return h(
    'li',
    {},
    h(
      'a',
      {
        class: 'level-link',
        href: levelPath(course, level),
        // Start fetching on intent, so the level is there by the time it opens.
        onpointerenter: () => void level.load(),
        onfocus: () => void level.load(),
      },
      first && h('span', { class: 'start-here' }, 'Start here'),
      level.title,
      h(
        'span',
        { class: 'balls', role: 'img', 'aria-label': `${met} of ${level.goals} goals met` },
        ...Array.from({ length: level.goals }, (_, i) => h('i', { 'data-met': i < met })),
      ),
    ),
  );
}
