import { describe, expect, test } from 'vitest';
import { resolveVueMatomoPlugin } from '~/utils/vueMatomoPlugin';

describe('resolveVueMatomoPlugin', () => {
  const install = () => undefined;

  test('accepts the install function when the bundler unwraps the default export', () => {
    expect(resolveVueMatomoPlugin(install)).toBe(install);
  });

  test('unwraps the CommonJS exports object that Vite 8 passes as default', () => {
    expect(resolveVueMatomoPlugin({ default: install, matomoKey: 'Matomo' })).toBe(install);
  });

  test.each([undefined, null, {}, { default: {} }, 'vue-matomo'])(
    'returns null when no install function is present: %j',
    (value) => {
      expect(resolveVueMatomoPlugin(value)).toBeNull();
    },
  );
});
