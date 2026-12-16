import { describe, expect, test } from 'vitest';
import { formatTimestamp } from '~/utils/formatTimestamp';

describe('formatTimestamp', () => {
  const noonUtc = '2026-03-04T12:00:00Z';

  test('uses the page language and German local time', () => {
    expect(formatTimestamp(noonUtc, 'de')).toBe('4.3.2026, 13:00:00');
    expect(formatTimestamp(noonUtc, 'en')).toBe('3/4/2026, 1:00:00 PM');
  });

  test('returns an empty text for missing or invalid values', () => {
    expect(formatTimestamp(undefined)).toBe('');
    expect(formatTimestamp('not a date')).toBe('');
  });
});
