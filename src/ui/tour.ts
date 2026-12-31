import type { CourseId } from '../courses/types.ts';
import { kinds, type Kind } from '../levels/forces.ts';
import { printed } from '../levels/sheet.ts';
import type { Ask, Step } from '../levels/types.ts';
import { h, key, withSymbols } from './dom.ts';
import { toMathML } from './math.ts';

interface Watch {
  /** A step opened. The scene should move to it. */
  show(step: Step): void;
  /** The player made a guess, so the arrows can appear. */
  reveal(): void;
  /** The player moved the step's slider, from 0 to 1. */
  scrub(at: number): void;
  closed(): void;
}

/**
 * "Why it works", one step at a time. The scene moves in on whatever the step is
 * about. On wide screens the sheet sits beside the scene, on phones below it.
 */
export function tour(steps: Step[], course: CourseId, watch: Watch) {
  let opener: HTMLElement | null = null;
  let index = 0;
  let slider: HTMLInputElement | undefined;

  const count = h('p', { class: 'step-count' });
  const title = h('h2', { id: 'tour-title', tabindex: -1 });
  const body = h('div', { class: 'step-body' });
  const hint = h('p', { class: 'hint', role: 'status' });
  const back = h('button', { type: 'button', class: 'step-back', onclick: () => go(index - 1), 'aria-keyshortcuts': 'ArrowLeft' }, key('←'), 'Back');
  const next = h('button', { type: 'button', class: 'step-next', onclick: () => (index === steps.length - 1 ? close() : go(index + 1)) });
  const root = h(
    'aside',
    { class: 'note', role: 'dialog', 'aria-labelledby': 'tour-title', hidden: true },
    h('button', { type: 'button', class: 'note-close', 'aria-label': 'Close', 'aria-keyshortcuts': 'Escape', onclick: close }, key('Esc'), '×'),
    h('div', { class: 'step' }, count, title, body, hint),
    h('div', { class: 'step-nav' }, back, next),
  );

  function go(to: number) {
    index = Math.min(steps.length - 1, Math.max(0, to));
    const step = steps[index]!;
    count.textContent = `Step ${index + 1} of ${steps.length}`;
    title.textContent = step.title;
    hint.textContent = '';
    slider = undefined;
    const answer = h(
      'div',
      { hidden: Boolean(step.ask) },
      h('p', {}, ...withSymbols(step.text)),
      step.sheet && given(step.sheet.flatMap((id) => printed(id, course) ?? [])),
      step.math && h('div', { class: 'work' }, ...[step.math].flat().map(equation)),
      step.scrub && scrubber(step.scrub),
    );
    const reveal = () => {
      answer.hidden = false;
      watch.reveal();
    };
    body.replaceChildren(...(step.ask ? [question(step.ask, reveal)] : []), answer);
    back.hidden = index === 0;
    next.replaceChildren(...(index === steps.length - 1 ? ['Try it yourself'] : ['Next', key('→')]));
    root.querySelector('.step')!.scrollTop = 0;
    watch.show(step);
    title.focus({ preventScroll: true });
  }

  function scrubber(label: string) {
    slider = h('input', { type: 'range', min: 0, max: 1, step: 0.005, value: 0 });
    slider.addEventListener('input', () => {
      slider!.style.setProperty('--fill', slider!.value);
      watch.scrub(slider!.valueAsNumber);
    });
    return h('label', { class: 'scrub slide' }, h('span', {}, label), slider);
  }

  function open() {
    // The math font is large, so it only loads for people who ask why.
    void import('./math-font.ts');
    opener = document.activeElement as HTMLElement | null;
    root.hidden = false;
    root.parentElement!.setAttribute('data-touring', '');
    go(0);
  }

  function close() {
    if (root.hidden) return;
    root.hidden = true;
    root.parentElement!.removeAttribute('data-touring');
    watch.closed();
    opener?.focus();
  }

  return {
    root,
    close,
    toggle: () => (root.hidden ? open() : close()),
    /** Moves by a number of steps, for the arrow keys. */
    turn: (by: number) => {
      if (!root.hidden && index + by >= 0 && index + by < steps.length) go(index + by);
    },
    /** Puts the step's slider where the scene is. */
    slideTo(at: number) {
      if (!slider) return;
      slider.value = String(at);
      slider.style.setProperty('--fill', slider.value);
    },
    /** Explains an arrow the player tapped. */
    explain(kind: Kind) {
      hint.textContent = kinds[kind].say;
      hint.scrollIntoView({ block: 'nearest' });
    },
  };
}

/** Asked before the arrows appear. Any choice shows the reason, and Next works without one. */
function question({ question, choices, right, because }: Ask, reveal: () => void) {
  const reply = h('p', { class: 'reply', role: 'status' });
  const buttons = choices.map((choice, i) =>
    h('button', {
      type: 'button',
      onclick: () => {
        buttons.forEach((button, j) => {
          button.toggleAttribute('data-right', j === right);
          button.toggleAttribute('data-picked', j === i);
        });
        reveal();
        reply.replaceChildren(h('strong', {}, i === right ? 'Yes. ' : 'Not quite. '), ...withSymbols(because));
      },
    }, ...withSymbols(choice)),
  );
  return h('div', { class: 'ask' }, h('p', {}, ...withSymbols(question)), h('div', { class: 'choices' }, ...buttons), reply);
}

/** The formulas a step starts from, the way the exam hands them out. */
function given(formulas: string[]) {
  return h('div', { class: 'given' }, h('p', {}, 'On your AP equation sheet'), ...formulas.map(equation));
}

function equation(source: string) {
  const holder = h('div', { class: 'equation' });
  // Safe: equations come from the level files in this repo, never from input.
  holder.innerHTML = `<math display="block"><mrow>${toMathML(source)}</mrow></math>`;
  return holder;
}
