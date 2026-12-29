import type { Control, Level, Readout, Values } from '../levels/types.ts';
import { h } from './dom.ts';

interface Actions {
  change(values: Values): void;
  run(): void;
}

/** Sliders, live readouts and the main button. */
export function controlDock(level: Level, start: Values, { change, run }: Actions) {
  const sliders = level.controls.map((control) => slider(control, start[control.id]!, change));
  const button = h('button', { type: 'button', class: 'go', onclick: run }, level.verb);
  const readings = h('dl', { class: 'readouts' });
  const actions = h('div', { class: 'actions' }, button);
  const rows: { value: HTMLElement; bar: HTMLElement }[] = [];

  return {
    root: h('div', { class: 'dock' }, ...sliders.map((item) => item.root), readings, actions),
    actions,
    show(values: Values) {
      for (const item of sliders) item.show(values[item.id]!);
    },
    busy(on: boolean) {
      // Not `disabled`, which would throw keyboard focus off the button.
      button.setAttribute('aria-disabled', String(on));
      for (const item of sliders) item.busy(on);
    },
    read(readouts: Readout[]) {
      readouts.forEach(({ label, value, amount, signed }, i) => {
        if (!rows[i]) {
          rows[i] = { value: h('span', { class: 'reading' }), bar: h('i', { class: signed ? 'bar signed' : 'bar', 'aria-hidden': 'true' }) };
          readings.append(h('div', {}, h('dt', {}, label), h('dd', {}, rows[i].value, rows[i].bar)));
        }
        rows[i].value.textContent = value;
        rows[i].bar.style.setProperty('--amount', amount.toFixed(3));
      });
    },
  };
}

function slider(control: Control, start: number, change: Actions['change']) {
  const { id, min, max, step } = control;
  const places = step < 0.1 ? 2 : step < 1 ? 1 : 0;
  const format = (value: number) => `${value.toFixed(places)}${control.unit === '°' ? '°' : ` ${control.unit}`}`;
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
      h('label', { for: input.id }, control.label, ' ', h('var', {}, control.symbol)),
      output,
      h('div', { class: 'slide' }, less, input, more),
    ),
  };
}
