import type { Unit, Course } from '../courses/types.ts';
import type { PlayableEntry } from '../levels/catalogue.ts';
import type { Level, LevelScene, Look, Result, Step, Values } from '../levels/types.ts';
import type { Screen } from '../main.ts';
import { goalsMet, recordGoals } from '../progress.ts';
import { levelPath, rackPath, type Route } from '../router.ts';
import type { ForceLayer } from '../stage/arrows.ts';
import type { Stage } from '../stage/stage.ts';
import { papers } from '../styles/papers.ts';
import { controlDock } from '../ui/controls.ts';
import { h, prefersReducedMotion } from '../ui/dom.ts';
import { forcePins } from '../ui/pins.ts';
import { tour } from '../ui/tour.ts';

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
      const [level, { getStage }, { ForceLayer }] = await Promise.all([
        entry.load(),
        import('../stage/stage.ts'),
        import('../stage/arrows.ts'),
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
      running = { stage, stop: mount(root, stage, level, (parent) => new ForceLayer(parent, 40), { course, unit, entry }) };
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

function mount(root: HTMLElement, stage: Stage, level: Level, layerOn: (parent: Stage['props']) => ForceLayer, place: { course: Course; unit: Unit; entry: PlayableEntry }) {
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

  // The explanation borrows the scene: it poses the run at a moment and moves the camera in.
  const guide = tour(level.steps[course.id] ?? level.steps.default, {
    show: showStep,
    reveal() {
      guessing = false;
      pose();
    },
    scrub(at) {
      moment = aim = at;
      pose();
    },
    closed() {
      step = look = undefined;
      closeUp.draw([]);
      pins.show([]);
      scene.set(values);
      dock.read(scene.readouts());
      measure();
      stage.wake();
    },
  });
  const closeUp = layerOn(stage.props);
  const pins = forcePins(stage, guide.explain);
  const jump = prefersReducedMotion();
  let step: Step | undefined;
  let look: Look | undefined;
  let posed: Values = values;
  let moment = 0;
  let aim = 0;
  let guessing = false;

  const layer = h('button', { type: 'button', class: 'quiet', 'aria-pressed': 'false', onclick: toggleLayer }, level.overlayLabel);
  const walk = h('button', { type: 'button', class: 'quiet', 'aria-pressed': 'false', onclick: toggleWalk }, 'Look around');
  const why = h('button', { type: 'button', class: 'quiet', onclick: () => guide.toggle() }, 'Why it works');
  top.append(h('ol', { class: 'goals', 'aria-label': 'Goals' }, ...goals.values()), h('div', { class: 'tools' }, layer, walk, why));
  root.append(pins.root, h('footer', { class: 'play-bottom' }, headline, dock.root), guide.root);
  offerNext();

  function change(next: Values) {
    if (running || step) return;
    values = { ...values, ...next };
    dock.show(values);
    scene.set(values);
    dock.read(scene.readouts());
    stage.wake();
  }

  function run() {
    if (running || step) return;
    running = true;
    dock.busy(true);
    root.dataset.tried = '';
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

  function showStep(next: Step) {
    if (walking) toggleWalk();
    if (running) {
      running = false;
      dock.busy(false);
    }
    const settings = next.values ? { ...values, ...next.values } : values;
    const same = step && level.controls.every(({ id }) => settings[id] === posed[id]);
    if (!same) {
      scene.set(settings);
      moment = 0;
    }
    posed = settings;
    step = next;
    guessing = Boolean(next.ask);
    aim = typeof next.at === 'string' ? scene.moment!(next.at) : (next.at ?? 0);
    guide.slideTo(aim);
    if (jump) moment = aim;
    pose();
    measure();
  }

  function pose() {
    look = scene.look(step!.view, moment);
    if (guessing) look = { ...look, forces: [] };
    closeUp.draw(look.forces, (look.focus.top - look.focus.bottom) * 0.011);
    pins.show(look.forces);
    stage.wake();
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
    if (event.button !== 0 || step || (running && !walking)) return;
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
    if (event.key === 'Escape') guide.close();
    const typing = event.target instanceof HTMLInputElement;
    if (step && !typing && event.key === 'ArrowRight') guide.turn(1);
    if (step && !typing && event.key === 'ArrowLeft') guide.turn(-1);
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
    const [title, list, tools] = ['.play-title', '.goals', '.tools'].map((part) => top.querySelector(part)!.getBoundingClientRect()) as [DOMRect, DOMRect, DOMRect];
    // The buttons usually sit in a corner, where the scene may rise beside them. On phones they get a row of their own.
    const header = Math.max(title.bottom, list.bottom, tools.top >= list.bottom ? tools.bottom + 8 : 0);
    const sheet = guide.root.getBoundingClientRect();
    const beside = step && sheet.width < box.width * 0.7;
    stage.setInsets({
      top: header - box.top + (step ? 12 : 0),
      right: 16 + (beside ? sheet.width : 0),
      bottom: !step ? box.bottom - bottom.top : beside ? 24 : sheet.height + 12,
      left: 16,
    });
  }
  const watcher = new ResizeObserver(measure);
  watcher.observe(root);
  watcher.observe(top);
  watcher.observe(root.querySelector('.play-bottom')!);
  watcher.observe(guide.root);
  measure();

  scene.set(values);
  dock.read(scene.readouts());
  const still = prefersReducedMotion();
  stage.play({
    bounds: () => look?.focus ?? scene.bounds(),
    update(dt) {
      if (step) {
        if (Math.abs(aim - moment) < 0.0005) return false;
        // Play the run forward or back to the moment this step is about.
        moment += (aim - moment) * (still ? 1 : 1 - Math.exp(-dt * 4));
        if (Math.abs(aim - moment) < 0.001) moment = aim;
        pose();
        return true;
      }
      const moving = scene.update(dt);
      if (moving) dock.read(scene.readouts());
      return moving;
    },
  });
  stage.drawn = pins.place;
  requestAnimationFrame(() => stage.canvas.setAttribute('data-ready', ''));

  return () => {
    listeners.abort();
    watcher.disconnect();
    stage.canvas.removeAttribute('data-ready');
    stage.canvas.removeAttribute('data-walking');
  };
}
