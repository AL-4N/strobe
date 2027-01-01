import type { Control } from '../levels/types.ts';
import { h, key } from './dom.ts';

interface Actions {
  /** The player has committed to a number. */
  answer(reply: number): void;
  another(): void;
}

/** Reads what people type: "9.5", "9,5", "38°", "1,000 V". */
export function readNumber(text: string): number | undefined {
  let tidy = text.trim().replace(/[−–]/g, '-').replace(/\s/g, '');
  tidy = /^-?\d{1,3}(,\d{3})+(\D|$)/.test(tidy) ? tidy.replace(/,/g, '') : tidy.replace(',', '.');
  const found = /^-?(\d+\.?\d*|\.\d+)/.exec(tidy);
  return found ? Number(found[0]) : undefined;
}

/** Three figures and the unit: "37.7°", "0.44 m". */
export function said({ unit }: Pick<Control, 'unit'>, value: number) {
  const number = String(Number(value.toPrecision(3))).replace('-', '−');
  return `${number}${unit === '°' || !unit ? unit : ` ${unit}`}`;
}

/** Takes the place of the sliders: one number to fill in, and one go at it. */
export function shotDock(verb: string, { answer, another }: Actions) {
  let control: Control | undefined;
  const input = h('input', { type: 'text', id: 'reply', inputmode: 'decimal', autocomplete: 'off', 'aria-describedby': 'reply-note', oninput: () => (note.textContent = '') });
  const label = h('label', { for: 'reply' });
  const unit = h('span', { class: 'reply-unit' });
  const note = h('p', { id: 'reply-note', class: 'reply-note', role: 'alert' });
  const go = h('button', { type: 'submit', class: 'go' }, verb, key('Enter'));
  const more = h('button', { type: 'button', class: 'go', hidden: true, onclick: another }, 'New numbers');
  const root = h('form', { class: 'shot', hidden: true }, h('div', { class: 'reply-box' }, label, h('div', { class: 'reply-line' }, input, unit), note), go, more);

  root.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!control || input.readOnly) return;
    const reply = readNumber(input.value);
    if (reply === undefined) note.textContent = 'Type a number.';
    else if (reply < control.min || reply > control.max) note.textContent = `It only goes from ${said(control, control.min)} to ${said(control, control.max)} here.`;
    else {
      input.readOnly = true;
      note.textContent = '';
      go.setAttribute('aria-disabled', 'true');
      answer(reply);
      return;
    }
    input.focus();
  });

  return {
    root,
    focus: () => input.focus({ preventScroll: true }),
    ask(next: Control) {
      control = next;
      label.replaceChildren(next.label, ' ', ...(next.symbol ? [h('var', {}, next.symbol)] : []));
      unit.textContent = next.unit;
      input.value = note.textContent = '';
      input.readOnly = false;
      go.removeAttribute('aria-disabled');
      go.hidden = false;
      more.hidden = true;
    },
    /** The run is over. */
    settle() {
      const typing = root.contains(document.activeElement);
      go.hidden = true;
      more.hidden = false;
      if (typing) more.focus({ preventScroll: true });
    },
  };
}
