/**
 * Turns short equation text into MathML, so levels can write `v^2/r = g tan θ`.
 *
 * `a/b` makes a fraction, `{...}` groups, `_` and `^` make sub- and superscripts,
 * `sqrt{...}` a root, `vec{...}` an arrow on top, `hat{...}` a hat, `abs{...}` and
 * `par{...}` bars and brackets as tall as what's inside, and "quotes" plain words.
 * Letters are symbols, one each.
 * Two spaces in a row leave a gap, which plain words need on both sides.
 */
export function toMathML(source: string): string {
  let i = 0;
  let raised = false;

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
    // A stacked fraction up in an exponent is too small to read, so books use a slash there.
    return raised ? `${top}<mo lspace="0" rspace="0">/</mo>${scripted()}` : `<mfrac>${top}${scripted()}</mfrac>`;
  }

  function scripted(): string {
    const base = atom();
    let sub = '';
    let sup = '';
    while (source[i] === '_' || source[i] === '^') {
      const [low, outer] = [source[i++] === '_', raised];
      raised = true;
      if (low) sub = atom();
      else sup = atom();
      raised = outer;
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
    const wrap = /^(vec|hat|abs|par)\{/.exec(rest)?.[1] as keyof typeof wraps | undefined;
    if (wrap) {
      take(4);
      return wraps[wrap](row('}'));
    }
    if (rest[0] === '°') {
      take(1);
      return '<mi>°</mi>';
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
    // A minus with nothing to take away from belongs to what follows it.
    if (rest[0] === '-' && /(?:^|[=<>≤≥≈≠∝({,|])\s*$/.test(source.slice(0, i))) {
      take(1);
      return '<mo form="prefix">−</mo>';
    }
    take(1);
    if ('()|[]'.includes(rest[0]!)) return `<mo stretchy="false">${rest[0]}</mo>`;
    return `<mo>${safe(rest[0] === '-' ? '−' : rest[0]!)}</mo>`;
  }

  return row();
}

const over = (mark: string) => (inside: string) => `<mover accent="true"><mrow>${inside}</mrow><mo stretchy="false">${mark}</mo></mover>`;
const between = (open: string, close: string) => (inside: string) =>
  `<mrow><mo fence="true" stretchy="true" lspace="0" rspace="0">${open}</mo>${inside}<mo fence="true" stretchy="true" lspace="0" rspace="0">${close}</mo></mrow>`;
const wraps = { vec: over('→'), hat: over('^'), abs: between('|', '|'), par: between('(', ')') };

const safe = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
