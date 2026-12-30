/**
 * Turns short equation text into MathML, so levels can write `v^2/r = g tan θ`.
 *
 * `a/b` makes a fraction, `{...}` groups, `_` and `^` make sub- and superscripts,
 * `sqrt{...}` a root, and "quotes" plain words. Letters are symbols, one each.
 * Two spaces in a row leave a gap, which plain words need on both sides.
 */
export function toMathML(source: string): string {
  let i = 0;

  function row(end?: string): string {
    let out = '';
    while (i < source.length && source[i] !== end) {
      if (source.startsWith('  ', i)) {
        out += '<mspace width="0.45em"></mspace>';
        i += 2;
      } else if (source[i] === ' ') i++;
      else out += term();
    }
    if (end) i++;
    return out;
  }

  function term(): string {
    const top = scripted();
    if (source[i] !== '/') return top;
    i++;
    return `<mfrac>${top}${scripted()}</mfrac>`;
  }

  function scripted(): string {
    const base = atom();
    let sub = '';
    let sup = '';
    while (source[i] === '_' || source[i] === '^') {
      if (source[i++] === '_') sub = atom();
      else sup = atom();
    }
    if (sub && sup) return `<msubsup>${base}${sub}${sup}</msubsup>`;
    if (sub) return `<msub>${base}${sub}</msub>`;
    if (sup) return `<msup>${base}${sup}</msup>`;
    return base;
  }

  function atom(): string {
    const rest = source.slice(i);
    const take = (length: number) => (i += length);
    if (rest[0] === '{') {
      take(1);
      return `<mrow>${row('}')}</mrow>`;
    }
    if (rest.startsWith('sqrt{')) {
      take(5);
      return `<msqrt>${row('}')}</msqrt>`;
    }
    const words = /^"([^"]*)"/.exec(rest);
    if (words) {
      take(words[0].length);
      return `<mtext>${safe(words[1]!)}</mtext>`;
    }
    const number = /^\d+(?:\.\d+)?/.exec(rest);
    if (number) {
      take(number[0].length);
      return `<mn>${number[0]}</mn>`;
    }
    const name = /^(?:sin|cos|tan|ln)(?![a-z])/.exec(rest);
    if (name) {
      take(name[0].length);
      return `<mrow><mspace width="0.12em"></mspace><mi>${name[0]}</mi><mo>&#8289;</mo><mspace width="0.12em"></mspace></mrow>`;
    }
    const letter = /^\p{L}/u.exec(rest);
    if (letter) {
      take(letter[0].length);
      return `<mi>${letter[0]}</mi>`;
    }
    take(1);
    if ('()|[]'.includes(rest[0]!)) return `<mo stretchy="false">${rest[0]}</mo>`;
    return `<mo>${safe(rest[0] === '-' ? '−' : rest[0]!)}</mo>`;
  }

  return row();
}

const safe = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
