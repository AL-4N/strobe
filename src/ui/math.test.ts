import { expect, test } from 'vitest';
import { toMathML } from './math.ts';

test('letters are separate symbols and numbers stay whole', () => {
  expect(toMathML('12.5mg')).toBe('<mn>12.5</mn><mi>m</mi><mi>g</mi>');
});

test('a slash joins the two things beside it', () => {
  expect(toMathML('v^2/r')).toBe('<mfrac><msup><mi>v</mi><mn>2</mn></msup><mi>r</mi></mfrac>');
  expect(toMathML('{2h}/R')).toBe('<mfrac><mrow><mn>2</mn><mi>h</mi></mrow><mi>R</mi></mfrac>');
});

test('subscripts, words, functions and roots', () => {
  expect(toMathML('F_"net"')).toBe('<msub><mi>F</mi><mtext>net</mtext></msub>');
  expect(toMathML('tan θ')).toBe('<mrow><mspace width="0.12em"></mspace><mi>tan</mi><mo>&#8289;</mo><mspace width="0.12em"></mspace></mrow><mi>θ</mi>');
  expect(toMathML('sqrt{gR}')).toBe('<msqrt><mi>g</mi><mi>R</mi></msqrt>');
  expect(toMathML('x_1^2')).toBe('<msubsup><mi>x</mi><mn>1</mn><mn>2</mn></msubsup>');
});

test('signs that mean something in HTML are escaped', () => {
  expect(toMathML('a < b')).toBe('<mi>a</mi><mo>&lt;</mo><mi>b</mi>');
});

test('two spaces leave a gap around words', () => {
  expect(toMathML('a  "so"  b')).toBe('<mi>a</mi><mspace width="0.45em"></mspace><mtext>so</mtext><mspace width="0.45em"></mspace><mi>b</mi>');
});

test('arrows on vectors, and bars and brackets as tall as what they hold', () => {
  expect(toMathML('mvec{v}')).toBe('<mi>m</mi><mover accent="true"><mrow><mi>v</mi></mrow><mo stretchy="false">→</mo></mover>');
  expect(toMathML('vec{F}_"net"')).toMatch(/^<msub><mover.*<\/mover><mtext>net<\/mtext><\/msub>$/);
  expect(toMathML('abs{a/b}')).toMatch(/^<mrow><mo fence="true"[^>]*>\|<\/mo><mfrac>.*<\/mfrac><mo fence="true"[^>]*>\|<\/mo><\/mrow>$/);
  expect(toMathML('par{a/b}^2')).toMatch(/^<msup><mrow>.*<\/mrow><mn>2<\/mn><\/msup>$/);
});

test('a minus sign hugs what follows when nothing comes before it', () => {
  expect(toMathML('F = -kx')).toContain('<mo form="prefix">−</mo><mi>k</mi>');
  expect(toMathML('a - b')).toBe('<mi>a</mi><mo>−</mo><mi>b</mi>');
  expect(toMathML('mg - (-v)')).toContain('<mo>−</mo><mo stretchy="false">(</mo><mo form="prefix">−</mo>');
});

test('a fraction in an exponent uses a slash, and one beside it still stacks', () => {
  expect(toMathML('e^{-t/{RC}}')).toBe('<msup><mi>e</mi><mrow><mo form="prefix">−</mo><mi>t</mi><mo lspace="0" rspace="0">/</mo><mrow><mi>R</mi><mi>C</mi></mrow></mrow></msup>');
  expect(toMathML('x^2/r')).toContain('<mfrac>');
});
