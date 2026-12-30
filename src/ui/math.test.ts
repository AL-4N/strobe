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
