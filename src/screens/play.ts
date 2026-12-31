import type { Unit, Course } from '../courses/types.ts';
import type { PlayableEntry } from '../levels/catalogue.ts';
import type { Dare } from '../levels/dares.ts';
import type { Question } from '../levels/one-shots.ts';
import type { Control, Level, LevelScene, Look, Result, Step, Values } from '../levels/types.ts';
import { challengeLink, readChallenge, send, type Challenge } from '../links.ts';
import type { Screen } from '../main.ts';
import { goalsMet, hintsDone, recordGoals, wantsHints } from '../progress.ts';
import { levelPath, rackPath, type Route } from '../router.ts';
import { cheer, hush, play, setSound, soundOn, wake } from '../sound.ts';
import type { ForceLayer } from '../stage/arrows.ts';
import type { Stage } from '../stage/stage.ts';
import { papers } from '../styles/papers.ts';
import { coach } from '../ui/coach.ts';
import { amount, controlDock } from '../ui/controls.ts';
import { h, prefersReducedMotion, withSymbols } from '../ui/dom.ts';
import { said, shotDock } from '../ui/one-shot.ts';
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
        h('div', { class: 'play-nav' }, h('a', { class: 'back', href: rackPath(course) }, course.name), soundButton()),
        h('h1', { tabindex: -1 }, entry.title),
      ),
    ),
  );

  let left = false;
  let running: { stage: Stage; stop(): void } | undefined;

  async function enter() {
    try {
      const [level, { getStage }, { ForceLayer }, shots, { dares }] = await Promise.all([
        entry.load(),
        import('../stage/stage.ts'),
        import('../stage/arrows.ts'),
        import('../levels/one-shots.ts'),
        import('../levels/dares.ts'),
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
      const extras: Extras = {
        question: level.id in shots.oneShots ? (seed) => shots.question(level.id, level.controls, seed)! : undefined,
        dare: dares[level.id],
        challenge: readChallenge(location.search),
      };
      running = { stage, stop: mount(root, stage, level, (parent) => new ForceLayer(parent, 40), { course, unit, entry }, extras) };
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
      hush();
      running?.stop();
      running?.stage.close();
    },
  };
}

interface Extras {
  /** Writes the one-shot question with this number, on levels that have them. */
  question: ((seed: number) => Question) | undefined;
  dare: Dare | undefined;
  /** What came in with the link, if anything. */
  challenge: Challenge;
}

function soundButton() {
  const button = h('button', { type: 'button', class: 'sound', 'aria-label': 'Sound', 'aria-pressed': String(soundOn()) });
  // Safe: a fixed drawing, not input.
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="cone" d="M4 9.5h3.5L12.5 5v14l-5-4.5H4z"/><path class="waves" d="M16 9a4.2 4.2 0 0 1 0 6M18.6 6.4a8 8 0 0 1 0 11.2"/><path class="cross" d="m16.2 9.6 4.8 4.8m0-4.8-4.8 4.8"/></svg>';
  button.addEventListener('click', () => {
    setSound(!soundOn());
    button.setAttribute('aria-pressed', String(soundOn()));
    play({ play: 'click' });
  });
  return button;
}

function mount(root: HTMLElement, stage: Stage, level: Level, layerOn: (parent: Stage['props']) => ForceLayer, place: { course: Course; unit: Unit; entry: PlayableEntry }, { question, dare, challenge }: Extras) {
  const { course, unit } = place;
  const top = root.querySelector<HTMLElement>('.play-top')!;
  let values: Values = Object.fromEntries(level.controls.map((control) => [control.id, control.start]));
  let running = false;

  const met = goalsMet(level.id);
  const goals = new Map(
    level.goals.map((goal) => [goal.id, h('li', { 'data-met': met.has(goal.id) }, h('i', { 'aria-hidden': 'true' }), h('span', {}, goal.text))]),
  );
  const headline = h('p', { class: 'headline', role: 'status' });
  /** How to read the trail. */
  const legend = h('p', { class: 'legend' });

  const brief = h('p', { class: 'brief' }, level.brief);
  root.querySelector('.play-title')!.append(brief);

  stage.open(root, unit.paper);
  const scene: LevelScene = level.build(stage, finish, play);

  const dock = controlDock(level, values, { change, run: () => run() });
  const shotBox = shotDock(level.verb, { answer: takeShot, another: () => startShot() });
  /** What the player set up themselves, kept while a one-shot borrows the scene. */
  let own = values;
  let shot: Question | undefined;
  let reply: number | undefined;
  let replay = false;
  const after = h('div', { class: 'after' });
  const dareControl = level.controls.find(({ id }) => id === dare?.control);
  const next = h('a', { class: 'next', hidden: true });
  dock.actions.append(next);

  // The explanation borrows the scene: it poses the run at a moment and moves the camera in.
  const guide = tour(level.steps[course.id] ?? level.steps.default, course.id, {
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
  const single = question && h('button', { type: 'button', class: 'quiet single', 'aria-pressed': 'false', onclick: () => (shot ? endShot() : startShot()) }, 'One shot');
  const target = dare && dareControl && challenge.beat !== undefined ? within(dareControl, challenge.beat) : undefined;
  const dared = target === undefined ? undefined : h('li', { class: 'dared' }, h('i', { 'aria-hidden': 'true' }), h('span', {}, `Challenge: ${dare!.say(amount(dareControl!, target))}`));
  const list = h('ol', { class: 'goals', 'aria-label': 'Goals' }, dared, ...goals.values());
  top.append(list, h('div', { class: 'tools' }, layer, walk, why, single));
  root.append(pins.root, h('footer', { class: 'play-bottom' }, h('div', { class: 'said' }, headline, legend), after, dock.root, question && shotBox.root), guide.root);
  offerNext();

  // Only for someone's very first level, and not when a friend sent them here to do something else.
  const hints = wantsHints() && !Object.values(challenge).some((value) => value !== undefined) ? coach(root, hintsDone) : undefined;
  let hinted: 'set' | 'go' | 'goals' = 'set';

  function change(next: Values) {
    if (running || step || shot) return;
    if (hinted === 'set') {
      hinted = 'go';
      hints?.show({ at: dock.root.querySelector('.go')!, say: `Now press ${level.verb} and watch.` });
    } else if (hinted === 'goals') hints?.finish();
    values = { ...values, ...next };
    dock.show(values);
    scene.set(values);
    dock.read(scene.readouts());
    stage.wake();
  }

  function run() {
    if (running || step) return;
    wake();
    running = true;
    dock.busy(true);
    hints?.hide();
    root.dataset.tried = '';
    headline.textContent = legend.textContent = '';
    after.replaceChildren();
    scene.run();
    stage.wake();
  }

  function finish(result: Result) {
    running = false;
    const beat = scene.beat?.();
    legend.textContent = beat ? `One mark every ${beat}` : '';
    if (shot) return settle(result.headline);
    dock.busy(false);
    const fresh = result.met.filter((id) => !goalsMet(level.id).has(id));
    recordGoals(level.id, result.met);
    for (const id of fresh) goals.get(id)?.setAttribute('data-met', 'new');
    const beaten = dared && result.met.includes(dare!.goal) && beats(values[dareControl!.id]!, target!);
    if (beaten && !dared.hasAttribute('data-met')) dared.setAttribute('data-met', 'new');
    if (fresh.length || beaten) cheer();
    if (dare && result.met.includes(dare.goal)) {
      const best = values[dareControl!.id]!;
      after.replaceChildren(sendButton(beaten ? 'Send it back' : 'Challenge a friend', { beat: best }, `Can you do this? ${dare.say(amount(dareControl!, best))}.`));
    }
    if (hints && hinted !== 'goals') {
      hinted = 'goals';
      hints.show({ at: list, below: true, say: fresh.length ? 'You met a goal, so its circle filled in. Try the others.' : 'Each circle is a goal. Change something and go again until one fills in.' });
    }
    headline.replaceChildren(
      result.headline,
      ...(fresh.length ? [h('span', { class: 'sr-only' }, `. Goal met: ${fresh.map((id) => level.goals.find((goal) => goal.id === id)?.text).join('; ')}`)] : []),
    );
    offerNext();
  }

  const beats = (value: number, than: number) => (dare!.want === 'less' ? value <= than + 1e-6 : value >= than - 1e-6);

  /** One shot: the level picks the numbers, the player works out the missing one and gets a single run to prove it. */
  function startShot(seed = 1 + Math.floor(Math.random() * 9999)) {
    if (running || !question) return;
    if (step) guide.close();
    if (walking) toggleWalk();
    hints?.finish();
    if (!shot) own = values;
    shot = question(seed);
    reply = undefined;
    replay = false;
    root.dataset.shot = '';
    single!.setAttribute('aria-pressed', 'true');
    brief.replaceChildren(...withSymbols(shot.text));
    headline.textContent = legend.textContent = '';
    after.replaceChildren();
    values = { ...Object.fromEntries(level.controls.map(({ id, start }) => [id, start])), ...shot.given };
    scene.set(values);
    shotBox.ask(shot.control);
    shotBox.focus();
    stage.wake();
  }

  function takeShot(answer: number) {
    reply = answer;
    values = { ...values, [shot!.control.id]: shot!.setting(answer) };
    scene.set(values);
    run();
  }

  function settle(said: string) {
    headline.textContent = said;
    if (replay) return;
    const { control, proved, answers, extreme, seed, close, setting } = shot!;
    const right = proved(reply!, said);
    if (right) cheer();
    after.replaceChildren(
      h('p', { role: 'status' }, verdict(control, reply!, right, answers.filter((answer) => !right || Math.abs(answer - setting(reply!)) > 0.01 * answer), extreme && !close(reply!) && proved(answers[0]!, said))),
      ...(right ? [] : [h('button', { type: 'button', class: 'quiet', onclick: showRight }, 'Watch the right one')]),
      sendButton('Send a friend these numbers', { numbers: seed }, `You get one shot. ${shot!.text.replace(/\*/g, '')}`),
    );
    shotBox.settle();
  }

  function showRight() {
    if (running || step || !shot) return;
    replay = true;
    const kept = [...after.children];
    values = { ...values, [shot.control.id]: shot.setting(shot.answers[0]!) };
    scene.set(values);
    run();
    after.replaceChildren(...kept);
  }

  function endShot() {
    if (running) return;
    if (step) guide.close();
    shot = undefined;
    delete root.dataset.shot;
    single!.setAttribute('aria-pressed', 'false');
    brief.textContent = level.brief;
    headline.textContent = legend.textContent = '';
    after.replaceChildren();
    values = own;
    scene.set(values);
    dock.read(scene.readouts());
    if (location.search) history.replaceState(null, '', location.pathname);
    stage.wake();
  }

  function sendButton(name: string, what: Challenge, text: string) {
    const button = h('button', { type: 'button', class: 'quiet' }, name);
    button.addEventListener('click', async () => {
      const url = challengeLink(location, what);
      const how = await send(url, text);
      if (how === 'copied') button.textContent = 'Link copied';
      if (how === 'failed') button.replaceWith(h('p', { class: 'link' }, url));
    });
    return button;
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
    hints?.finish();
    if (running) {
      running = false;
      hush();
      dock.busy(false);
      // A one-shot interrupted by the walkthrough can still be taken.
      if (shot && !replay) shotBox.ask(shot.control);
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
    // A one-shot keeps its question there.
    if (!shot) brief.replaceChildren(...(walking ? ['Drag to turn the scene', h('span', { class: 'keyed' }, ', or use the arrow keys'), '.'] : [level.brief]));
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
    if (event.button !== 0 || step || ((running || shot) && !walking)) return;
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
  // After a click, a button keeps the focus and would take the space bar for itself. Someone
  // using the mouse means the run, and only someone who tabbed there means the button.
  let tabbed = false;
  root.addEventListener('pointerdown', () => (tabbed = false), { signal, capture: true });
  addEventListener('keydown', (event) => {
    if (event.key === 'Tab') tabbed = true;
    if (event.key === 'Escape') guide.close();
    const typing = event.target instanceof HTMLInputElement;
    if (step && !typing && event.key === 'ArrowRight') guide.turn(1);
    if (step && !typing && event.key === 'ArrowLeft') guide.turn(-1);
    const target = event.target as HTMLElement;
    const spare = target.matches?.(tabbed ? 'input[type="range"]' : 'input[type="range"], .nudge, .picker button, .quiet');
    const onControl = target.closest?.('[role="dialog"]') || (!spare && target.closest?.('a, button, input'));
    if ((event.key === ' ' || event.key === 'Enter') && !onControl && !event.repeat) {
      event.preventDefault();
      // Some browsers still press a focused button when the key comes back up.
      if (target.matches?.('button')) target.blur();
      if (shot) shotBox.focus();
      else run();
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
    hints?.place();
  }
  const watcher = new ResizeObserver(measure);
  watcher.observe(root);
  watcher.observe(top);
  watcher.observe(root.querySelector('.play-bottom')!);
  watcher.observe(guide.root);
  hints?.show({ at: dock.root.querySelector('.control')!, say: 'Start here. Slide these to set things up.' });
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
  if (question && challenge.numbers) startShot(challenge.numbers);

  return () => {
    listeners.abort();
    watcher.disconnect();
    stage.canvas.removeAttribute('data-ready');
    stage.canvas.removeAttribute('data-walking');
  };
}

/** A number from a link, moved to the nearest setting the control has. */
function within({ min, max, step }: Control, value: number) {
  return Math.min(max, Math.max(min, Math.round(value / step) * step));
}

/** What the player said, and how it turned out. */
function verdict(control: Control, reply: number, right: boolean, others: number[], worked: boolean) {
  const names = others.slice(0, 2).map((answer) => said(control, answer)).join(' or ');
  const start = `You said ${said(control, reply)}`;
  if (right) return names ? `${start}, and that’s right. ${names} works too.` : `${start}, and that’s right.`;
  return worked ? `${start}. That works, but the limit is ${names}.` : `${start}. The answer is ${names}.`;
}
