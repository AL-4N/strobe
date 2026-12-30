import { h } from './dom.ts';

/** What the hint points at, and what it says. */
interface Tip {
  at: Element;
  say: string;
  below?: boolean;
}

/**
 * A speech bubble for someone's very first level. It points at one thing at a
 * time, moves on when the player does, and never stops them doing something else.
 */
export function coach(root: HTMLElement, done: () => void) {
  const words = h('p', { role: 'status' });
  const bubble = h('div', { class: 'tip', hidden: true }, words, h('button', { type: 'button', 'aria-label': 'Close hint', onclick: finish }, '×'));
  let tip: Tip | undefined;
  let over = false;
  root.append(bubble);

  function place() {
    if (!tip) return;
    const [frame, target] = [root.getBoundingClientRect(), tip.at.getBoundingClientRect()];
    const edge = 12;
    const middle = target.left + Math.min(target.width / 2, 160) - frame.left;
    const left = Math.max(edge, Math.min(frame.width - bubble.offsetWidth - edge, middle - bubble.offsetWidth / 2));
    const top = tip.below ? target.bottom - frame.top + 14 : target.top - frame.top - bubble.offsetHeight - 14;
    bubble.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    bubble.style.setProperty('--tail', `${Math.round(middle - left)}px`);
  }

  function finish() {
    if (over) return;
    over = true;
    tip = undefined;
    bubble.remove();
    done();
  }

  return {
    place,
    finish,
    show(next: Tip) {
      if (over) return;
      tip = next;
      words.textContent = next.say;
      bubble.hidden = false;
      bubble.toggleAttribute('data-below', Boolean(next.below));
      place();
    },
    hide() {
      tip = undefined;
      bubble.hidden = true;
    },
  };
}
