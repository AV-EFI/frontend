const SCHEMA_DOCS_ORIGIN = 'https://av-efi.github.io';

function originOf(url: string): string | undefined {
  try {
    return new URL(url).origin;
  } catch {
    return undefined;
  }
}

/**
 * Policy for the pages this frontend serves, to be sent as Content-Security-Policy-Report-Only.
 * `'unsafe-inline'` is needed for the inline payload script Nuxt adds to every page and for
 * component styles; tightening it needs nonces and is a later step.
 */
export function buildReportOnlyPolicy(matomoUrl: string): string {
  const matomoOrigin = originOf(matomoUrl);
  const withMatomo = (...sources: string[]) => (matomoOrigin ? [...sources, matomoOrigin] : sources).join(' ');

  return [
    "default-src 'self'",
    `script-src ${withMatomo("'self'", "'unsafe-inline'")}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src ${withMatomo("'self'", 'data:', 'blob:')}`,
    "font-src 'self' data:",
    `connect-src ${withMatomo("'self'", SCHEMA_DOCS_ORIGIN)}`,
    `frame-src 'self' ${SCHEMA_DOCS_ORIGIN}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
  ].join('; ');
}
