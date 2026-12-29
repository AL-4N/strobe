import type { Unit, Course } from '../courses/types.ts';
import type { PlayableEntry } from '../levels/catalogue.ts';
import type { Level, LevelScene, Result, Values } from '../levels/types.ts';
import type { Screen } from '../main.ts';
import { goalsMet, recordGoals } from '../progress.ts';
import { levelPath, rackPath, type Route } from '../router.ts';
import type { Stage } from '../stage/stage.ts';
import { papers } from '../styles/papers.ts';
import { controlDock } from '../ui/controls.ts';
import { h } from '../ui/dom.ts';
import { noteSheet } from '../ui/note.ts';

/** One level: full-bleed scene, goals along the top, controls along the bottom. */
export function playScreen({ course, unit, level: entry }: Extract<Route, { screen: 'play' }>): Screen {
  const paper = papers[unit.paper];
  const root = h(
    'main',
    { class: 'play', 'data-ink': paper.ink, style: { '--paper': paper.color } },
    h(
      'header',
      { class: 'play-top' },
      h(
        'div',
        { class: 'play-title' },
        h('a', { class: 'back', href: rackPath(course) }, course.name),
        h('h1', { tabindex: -1 }, entry.title),
      ),
    ),
  );

  let left = false;
  let running: { stage: Stage; stop(): void } | undefined;

  async function enter() {
    try {
      const [level, { getStage }] = await Promise.all([
        entry.load(),
        import('../stage/stage.ts'),
        // The rulers are drawn with this font, so it has to be here first.
        document.fonts.load('700 48px "Gabarito Variable"'),
      ]);
      if (left) return;
      let stage: Stage;
      try {
        stage = getStage();
      } catch {
        fail('This level needs WebGL, and this browser has it turned off. Turn on hardware acceleration in the browser’s settings, then reload.');
        return;
      }
      running = { stage, stop: mount(root, stage, level, { course, unit, entry }) };
    } catch (error) {
      console.error(error);
      if (!left) fail('This level didn’t load. Check your connection, then reload the page.');
    }
  }

  function fail(message: string) {
    root.append(h('p', { class: 'play-error', role: 'alert' }, message));
  }

  return {
    root,
    title: `${entry.title} | Strobe`,
    enter: () => void enter(),
    leave() {
      left = true;
      running?.stop();
      running?.stage.close();
    },
  };
}

function mount(root: HTMLElement, stage: Stage, level: Level, place: { course: Course; unit: Unit; entry: PlayableEntry }) {
  const { course, unit } = place;
  const top = root.querySelector<HTMLElement>('.play-top')!;
  let values: Values = Object.fromEntries(level.controls.map((control) => [control.id, control.start]));
  let running = false;

  const met = goalsMet(level.id);
  const goals = new Map(
    level.goals.map((goal) => [goal.id, h('li', { 'data-met': met.has(goal.id) }, h('i', { 'aria-hidden': 'true' }), h('span', {}, goal.text))]),
  );
  const headline = h('p', { class: 'headline', role: 'status' });

  root.querySelector('.play-title')!.append(h('p', { class: 'brief' }, level.brief));

  stage.open(root, unit.paper);
  const scene: LevelScene = level.build(stage, finish);

  const dock = controlDock(level, values, { change, run });
  const next = h('a', { class: 'next', hidden: true });
  dock.actions.append(next);
  const note = noteSheet(level.notes[course.id] ?? level.notes.default, measure);

  const layer = h('button', { type: 'button', class: 'quiet', 'aria-pressed': 'false', onclick: toggleLayer }, level.overlayLabel);
  const walk = h('button', { type: 'button', class: 'quiet', 'aria-pressed': 'false', onclick: toggleWalk }, 'Look around');
  const why = h('button', { type: 'button', class: 'quiet', onclick: () => note.toggle() }, 'Why it works');
  top.append(h('ol', { class: 'goals', 'aria-label': 'Goals' }, ...goals.values()), h('div', { class: 'tools' }, layer, walk, why));
  root.append(h('footer', { class: 'play-bottom' }, headline, dock.root), note.root);
  offerNext();

  function change(next: Values) {
    if (running) return;
    values = { ...values, ...next };
    dock.show(values);
    scene.set(values);
    dock.read(scene.readouts());
    stage.wake();
  }

  function run() {
    if (running) return;
    running = true;
    dock.busy(true);
    headline.textContent = '';
    scene.run();
    stage.wake();
  }

  function finish(result: Result) {
    running = false;
    dock.busy(false);
    const fresh = result.met.filter((id) => !goalsMet(level.id).has(id));
    recordGoals(level.id, result.met);
    for (const id of fresh) goals.get(id)?.setAttribute('data-met', 'new');
    headline.replaceChildren(
      result.headline,
      ...(fresh.length ? [h('span', { class: 'sr-only' }, `. Goal met: ${fresh.map((id) => level.goals.find((goal) => goal.id === id)?.text).join('; ')}`)] : []),
    );
    offerNext();
  }

  /** Once every goal is met, point at the next level in this course, or back at the rack. */
  function offerNext() {
    if (goalsMet(level.id).size < level.goals.length) return;
    const all = course.units.flatMap((other) => other.levels).filter((other) => other.playable);
    const after = all[all.findIndex((other) => other.id === level.id) + 1];
    next.href = after ? levelPath(course, after) : rackPath(course);
    next.textContent = after ? `Next: ${after.title}` : 'Back to the rack';
    next.hidden = false;
  }

  function toggleLayer() {
    const on = layer.getAttribute('aria-pressed') !== 'true';
    layer.setAttribute('aria-pressed', String(on));
    scene.overlay(on);
    stage.wake();
  }

  /** While looking around, dragging turns the scene instead of aiming. */
  function toggleWalk() {
    walking = !walking;
    walk.setAttribute('aria-pressed', String(walking));
    stage.canvas.toggleAttribute('data-walking', walking);
    stage.walk(walking);
  }

  // Drag anywhere in the scene to set the controls by hand.
  let walking = false;
  let dragging = false;
  const drag = (event: PointerEvent) => change(scene.drag(stage.toWorld(event.clientX, event.clientY)));
  const listeners = new AbortController();
  const { signal } = listeners;
  stage.canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || (running && !walking)) return;
    dragging = true;
    stage.canvas.setPointerCapture(event.pointerId);
    if (!walking) drag(event);
  }, { signal });
  root.addEventListener('pointermove', (event) => {
    if (dragging && walking) stage.orbit(event.movementX * -0.006, event.movementY * 0.006);
    else if (dragging) drag(event);
    else if (event.pointerType === 'mouse') stage.lean((event.clientX / innerWidth) * 2 - 1, (event.clientY / innerHeight) * 2 - 1);
  }, { signal });
  for (const type of ['pointerup', 'pointercancel'] as const) {
    stage.canvas.addEventListener(type, () => (dragging = false), { signal });
  }
  addEventListener('keydown', (event) => {
    if (event.key === 'Escape') note.close();
    const onControl = (event.target as Element).closest?.('a, button, input, [role="dialog"]');
    if ((event.key === ' ' || event.key === 'Enter') && !onControl && !event.repeat) {
      event.preventDefault();
      run();
    }
    const turns: Record<string, [number, number]> = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] };
    const turn = turns[event.key];
    if (walking && turn && !(event.target instanceof HTMLInputElement)) {
      event.preventDefault();
      stage.orbit(...turn);
    }
  }, { signal });

  function measure() {
    const box = root.getBoundingClientRect();
    const bottom = root.querySelector('.play-bottom')!.getBoundingClientRect();
    // The buttons sit in a corner, so the scene may rise beside them.
    const header = Math.max(...['.play-title', '.goals'].map((part) => top.querySelector(part)!.getBoundingClientRect().bottom));
    stage.setInsets({
      top: header - box.top,
      right: 16 + note.width(),
      bottom: box.bottom - bottom.top,
      left: 16,
    });
  }
  const watcher = new ResizeObserver(measure);
  watcher.observe(root);
  watcher.observe(top);
  watcher.observe(root.querySelector('.play-bottom')!);
  measure();

  scene.set(values);
  dock.read(scene.readouts());
  stage.play({
    bounds: () => scene.bounds(),
    update(dt) {
      const moving = scene.update(dt);
      if (moving) dock.read(scene.readouts());
      return moving;
    },
  });
  requestAnimationFrame(() => stage.canvas.setAttribute('data-ready', ''));

  return () => {
    listeners.abort();
    watcher.disconnect();
    stage.canvas.removeAttribute('data-ready');
    stage.canvas.removeAttribute('data-walking');
  };
}
