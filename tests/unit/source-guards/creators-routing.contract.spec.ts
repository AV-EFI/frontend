import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

describe('creators routing migration contract', () => {
  // The backend accepts the `creators` key natively, so no alias translation is needed.
  test('search requests carry no directors_or_editors alias', () => {
    for (const path of ['utils/search/searchRequestClient.ts', 'utils/search/searchStateMapping.ts']) {
      expect(read(path)).not.toContain('directors_or_editors');
    }
  });
});
