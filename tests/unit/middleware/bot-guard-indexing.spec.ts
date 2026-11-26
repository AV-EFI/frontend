import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

const headers = new Map<string, string>();
let userAgent = '';
let publicConfig: Record<string, unknown> = {};

vi.mock('h3', () => ({
  defineEventHandler: (handler: unknown) => handler,
  getRequestHeader: () => userAgent,
  setResponseHeader: (_event: unknown, name: string, value: string) => headers.set(name, value),
  createError: (input: { statusCode: number }) => Object.assign(new Error('blocked'), input),
}));
vi.mock('~/server/utils/clientIp', () => ({ getClientIp: () => '203.0.113.1' }));

const GOOGLEBOT = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';

let botGuard: (event: { path: string }) => void;

function robotsTagFor(path: string) {
  botGuard({ path });
  return headers.get('X-Robots-Tag');
}

beforeAll(async () => {
  vi.stubGlobal('useRuntimeConfig', () => ({ public: publicConfig }));
  botGuard = (await import('~/server/middleware/bot-guard')).default as unknown as typeof botGuard;
});

beforeEach(() => {
  headers.clear();
  userAgent = GOOGLEBOT;
  publicConfig = { releaseMode: 'release' };
});

describe('bot guard indexing headers in release mode', () => {
  test.each(['/', '/res/21.11155/ABC', '/search?query=Metropolis', '/news'])('lets allowlisted bots index %s', (path) => {
    expect(robotsTagFor(path)).toBe('index, follow, max-image-preview:large');
  });

  test.each(['/filmrel', '/filmrel/21.11155/ABC', '/filmrel/21.11155/ABC?lang=en'])('keeps %s out of the index', (path) => {
    expect(robotsTagFor(path)).toBe('noindex, follow, noarchive');
  });

  test.each([
    '/api/top-issuers',
    '/api/elastic/get_work_by_id/21.11155/ABC',
    '/api/cms/vocab?lang=de',
    '/api/cms/vocab',
    '/rest/v1/frontend/search',
    '/protected/dashboard',
    '/login?redirect=%2F',
  ])('keeps %s out of the index', (path) => {
    expect(robotsTagFor(path)).toBe('noindex, nofollow, noarchive');
  });

  test('also marks API responses to browsers as noindex', () => {
    userAgent = 'Mozilla/5.0';
    expect(robotsTagFor('/api/top-issuers')).toBe('noindex, nofollow, noarchive');
  });

  test('does not treat similar path names as filmrel', () => {
    expect(robotsTagFor('/filmrelations')).toBe('index, follow, max-image-preview:large');
  });
});
