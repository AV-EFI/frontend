import { describe, expect, test } from 'vitest';
import { isValidHandle } from '../../../utils/recordId';

describe('handle validation', () => {
  test.each(['21.11155/A37FAC2F-2527-4DFE-94FB-5C18D2569406', '21.T11998/abc_1.2'])('accepts %s', (value) => {
    expect(isValidHandle(value)).toBe(true);
  });

  test.each([
    '21.11155/..',
    '21.11155/../admin',
    '21.11155/a/b',
    '21.11155/a?x=1',
    '21.11155/a#x',
    '21.11155/%2e%2e',
    '../x',
    'abc',
  ])('rejects %s', (value) => {
    expect(isValidHandle(value)).toBe(false);
  });
});
