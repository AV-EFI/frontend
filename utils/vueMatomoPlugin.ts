import type { Plugin } from 'vue';

type VueMatomoInstall = (...args: unknown[]) => unknown;

const isInstallFunction = (value: unknown): value is VueMatomoInstall =>
  typeof value === 'function';

/**
 * vue-matomo ships only a CommonJS build whose `module.exports` is
 * `{ default: install, matomoKey }`. Depending on the bundler's CommonJS
 * interop, the dynamic import's `default` is either `install` itself or that
 * whole exports object. Vite 8 (Rolldown) gives the exports object, which
 * `app.use()` silently ignores in production because it has no `install`.
 */
export function resolveVueMatomoPlugin(importedDefault: unknown): Plugin | null {
  if (isInstallFunction(importedDefault)) return importedDefault as Plugin;

  const nestedDefault = (importedDefault as { default?: unknown } | null)?.default;
  if (isInstallFunction(nestedDefault)) return nestedDefault as Plugin;

  return null;
}
