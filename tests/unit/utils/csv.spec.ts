import { describe, expect, test } from 'vitest';
import { neutralizeCsvFormula, toCsvCell } from '../../../utils/csv';

describe('CSV cells', () => {
  test.each(['=1+1', '+cmd', '-2+3', '@SUM(A1)', '\t=1', '=HYPERLINK("x")'])('marks %j as text', (value) => {
    expect(neutralizeCsvFormula(value)).toBe(`'${value}`);
  });

  test.each(['Metropolis', '-5', '+3,5', '1920-1930', ''])('keeps %j unchanged', (value) => {
    expect(neutralizeCsvFormula(value)).toBe(value);
  });

  test('quotes the cell and doubles quotes', () => {
    expect(toCsvCell('="a"')).toBe('"\'=""a"""');
  });
});
