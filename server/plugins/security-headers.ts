import { getResponseHeader, setResponseHeader } from 'h3';
import { buildReportOnlyPolicy } from '../utils/contentSecurityPolicy';

// Headers that need no product decision: AVefi uses no camera, microphone or location, and
// browsers should not guess content types. Route rules that set one of them explicitly win.
const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('beforeResponse', (event) => {
    const config = useRuntimeConfig(event);
    // Collects violations in the browser console only; nothing is blocked. Enabled on testbed (#250).
    if (config.cspReportOnly && getResponseHeader(event, 'Content-Security-Policy-Report-Only') === undefined) {
      setResponseHeader(event, 'Content-Security-Policy-Report-Only', buildReportOnlyPolicy(String(config.public.matomoUrl ?? '')));
    }

    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      if (getResponseHeader(event, name) === undefined) {
        setResponseHeader(event, name, value);
      }
    }
  });
});
