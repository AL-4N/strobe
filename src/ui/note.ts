import type { Note } from '../levels/types.ts';
import { h } from './dom.ts';

/** The explanation, on a white sheet. On wide screens it sits beside the scene, which stays playable. */
export function noteSheet(note: Note, moved: () => void) {
  let opener: HTMLElement | null = null;
  const title = h('h2', { id: 'note-title', tabindex: -1 }, note.title);
  const root = h(
    'aside',
    { class: 'note', role: 'dialog', 'aria-labelledby': 'note-title', hidden: true },
    h('button', { type: 'button', class: 'note-close', 'aria-label': 'Close', onclick: close }, '×'),
    title,
    ...note.body.map((part) => ('text' in part ? h('p', {}, ...withSymbols(part.text)) : equation(part.math))),
  );

  function open() {
    // The math font is large, so it only loads for people who read a note.
    void import('./math-font.ts');
    opener = document.activeElement as HTMLElement | null;
    root.hidden = false;
    root.parentElement!.setAttribute('data-note', '');
    title.focus({ preventScroll: true });
    moved();
  }

  function close() {
    if (root.hidden) return;
    root.hidden = true;
    root.parentElement!.removeAttribute('data-note');
    opener?.focus();
    moved();
  }

  return {
    root,
    close,
    toggle: () => (root.hidden ? open() : close()),
    /** Width taken from the scene, in pixels. Zero when the sheet lies over it instead. */
    width: () => (root.hidden || !matchMedia('(min-width: 68.01rem)').matches ? 0 : root.offsetWidth),
  };
}

/** Text between asterisks is a physics symbol: "the loop is *2R* tall". */
const withSymbols = (text: string) => text.split('*').map((part, i) => (i % 2 ? h('var', {}, part) : part));

function equation(markup: string) {
  const holder = h('div', { class: 'equation' });
  // Safe: equations come from the level files in this repo, never from input.
  holder.innerHTML = `<math display="block"><mrow>${markup}</mrow></math>`;
  return holder;
}
