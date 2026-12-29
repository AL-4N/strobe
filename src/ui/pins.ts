import { SHORTEST } from '../stage/arrows.ts';
import { kinds, type Force, type Kind } from '../levels/forces.ts';
import type { Stage } from '../stage/stage.ts';
import { h } from './dom.ts';

/** Names beside the arrows in a close-up. They follow the scene, and tapping one explains it. */
export function forcePins(stage: Stage, explain: (kind: Kind) => void) {
  const root = h('div', { class: 'pins' });
  let shown: { force: Force; pin: HTMLElement }[] = [];
  let key = '';

  function place() {
    const spots = shown.map(({ force, pin }) => {
      const { x, y, by } = force;
      const tail = stage.toScreen(x, y);
      const tip = stage.toScreen(x + by[0], y + by[1]);
      const length = Math.hypot(tip.left - tail.left, tip.top - tail.top) || 1;
      const gap = 12;
      const [ux, uy] = [(tip.left - tail.left) / length, (tip.top - tail.top) / length];
      // Pushed out past the tip by its own half-size, so it never covers the arrowhead.
      const out = gap + Math.abs(ux) * pin.offsetWidth * 0.5 + Math.abs(uy) * pin.offsetHeight * 0.5;
      return { pin, left: tip.left + ux * out, top: tip.top + uy * out, w: pin.offsetWidth, h: pin.offsetHeight };
    });
    // Slide labels that landed on each other apart, sideways.
    for (const [i, a] of spots.entries()) {
      for (const b of spots.slice(i + 1)) {
        const over = (a.w + b.w) / 2 + 4 - Math.abs(a.left - b.left);
        if (over <= 0 || Math.abs(a.top - b.top) > (a.h + b.h) / 2) continue;
        const side = a.left <= b.left ? 1 : -1;
        a.left -= (side * over) / 2;
        b.left += (side * over) / 2;
      }
    }
    for (const { pin, left, top } of spots) pin.style.translate = `calc(${left.toFixed(1)}px - 50%) calc(${top.toFixed(1)}px - 50%)`;
  }

  return {
    root,
    place,
    show(forces: Force[]) {
      const named = forces.filter(({ kind, label, by }) => (label ?? kinds[kind].label) && Math.hypot(...by) >= SHORTEST);
      const wanted = named.map(({ kind, label }) => `${kind}:${label ?? ''}`).join('|');
      if (wanted !== key) {
        key = wanted;
        const pins = named.map(({ kind, label }) => {
          const [main, sub] = (label ?? kinds[kind].label).split('_');
          return h('button', { type: 'button', class: 'pin', 'data-color': kinds[kind].color, onclick: () => explain(kind) }, h('var', {}, main), sub && h('sub', {}, sub));
        });
        root.replaceChildren(...pins);
        shown = named.map((force, i) => ({ force, pin: pins[i]! }));
      } else {
        shown = named.map((force, i) => ({ force, pin: shown[i]!.pin }));
      }
    },
  };
}
