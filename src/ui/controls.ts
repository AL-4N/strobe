import { clamp } from '../physics/constants.ts';
import type { Control, Level, Readout, Values } from '../levels/types.ts';
import { h, key } from './dom.ts';

interface Actions {
  change(values: Values): void;
  run(): void;
}

/** A setting as the player reads it: "8.8 m/s", "35°". */
export function amount({ unit, step }: Pick<Control, 'unit' | 'step'>, value: number) {
  const places = step < 0.1 ? 2 : step < 1 ? 1 : 0;
  return `${value.toFixed(places).replace('-', '−')}${unit === '°' || !unit ? unit : ` ${unit}`}`;
}

/** Sliders, live readouts and the main button. */
export function controlDock(level: Level, start: Values, { change, run }: Actions) {
  const sliders = level.controls.map((control) => (control.names ? picker : slider)(control, start[control.id]!, change));
  const button = h('button', { type: 'button', class: 'go', 'aria-keyshortcuts': 'Space', onclick: run }, level.verb, key('Space'));
  const readings = h('dl', { class: 'readouts' });
  const actions = h('div', { class: 'actions' }, button);
  const root = h('div', { class: 'dock', 'data-controls': sliders.length }, ...sliders.map((item) => item.root), readings, actions);
  const rows: { value: HTMLElement; bar: HTMLElement }[] = [];
  let held: HTMLElement | undefined;

  return {
    root,
    actions,
    show(values: Values) {
      for (const item of sliders) item.show(values[item.id]!);
    },
    busy(on: boolean) {
      // Not `disabled`, which would throw keyboard focus off the button.
      button.setAttribute('aria-disabled', String(on));
      const focused = document.activeElement as HTMLElement;
      if (on) held = root.contains(focused) && focused.matches(':focus-visible') ? focused : undefined;
      for (const item of sliders) item.busy(on);
      // The sliders do get disabled, so give the focus back to one that was started from.
      if (!on && document.activeElement === document.body) held?.focus({ preventScroll: true });
    },
    read(readouts: Readout[]) {
      readouts.forEach(({ label, value, amount, signed }, i) => {
        if (!rows[i]) {
          rows[i] = { value: h('span', { class: 'reading' }), bar: h('i', { class: signed ? 'bar signed' : 'bar', 'aria-hidden': 'true' }) };
          readings.append(h('div', {}, h('dt', {}, label), h('dd', {}, rows[i].value, rows[i].bar)));
        }
        rows[i].value.textContent = value;
        rows[i].bar.style.setProperty('--amount', clamp(amount, signed ? -0.5 : 0, signed ? 0.5 : 1).toFixed(3));
      });
    },
  };
}

/** A row of buttons, for picking one of a few things. */
function picker(control: Control, start: number, change: Actions['change']) {
  const { id, min, names = [] } = control;
  const buttons = names.map((name, i) => h('button', { type: 'button', onclick: () => change({ [id]: min + i }) }, name));
  const show = (value: number) => buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(min + i === value)));
  show(start);
  return {
    id,
    show,
    busy(on: boolean) {
      for (const button of buttons) button.disabled = on;
    },
    root: h('div', { class: 'control', role: 'group', 'aria-label': control.label }, h('span', {}, control.label), h('div', { class: 'picker' }, ...buttons)),
  };
}

function slider(control: Control, start: number, change: Actions['change']) {
  const { id, min, max, step } = control;
  const format = (value: number) => amount(control, value);
  const set = (value: number) => change({ [id]: Math.min(max, Math.max(min, Math.round(value / step) * step)) });

  const input = h('input', { type: 'range', id: `control-${id}`, min, max, step, value: start, oninput: () => set(input.valueAsNumber) });
  const output = h('output', { for: input.id });
  const nudge = (by: number, name: string, sign: string) =>
    h('button', { type: 'button', class: 'nudge', 'aria-label': `${name} ${control.label.toLowerCase()}`, onclick: () => set(input.valueAsNumber + by) }, sign);
  const less = nudge(-step, 'Lower', '−');
  const more = nudge(step, 'Raise', '+');

  const show = (value: number) => {
    input.value = String(value);
    input.style.setProperty('--fill', String((value - min) / (max - min)));
    input.setAttribute('aria-valuetext', format(value));
    output.textContent = format(value);
  };
  show(start);

  return {
    id,
    show,
    busy(on: boolean) {
      input.disabled = less.disabled = more.disabled = on;
    },
    root: h(
      'div',
      { class: 'control' },
      h('label', { for: input.id }, control.label, ' ', control.symbol && h('var', {}, control.symbol)),
      output,
      h('div', { class: 'slide' }, less, input, more),
    ),
  };
}
