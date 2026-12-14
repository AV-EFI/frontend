import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { H3Event } from 'h3';

describe('session lookup', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  test('sends the cookie to the configured site, not to the requested host', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ authenticated: false });
    vi.doMock('ofetch', () => ({ $fetch: fetchMock }));
    vi.doMock('h3', () => ({
      createError: vi.fn(),
      getRequestHeader: vi.fn().mockReturnValue('session=1'),
      getRequestURL: vi.fn().mockReturnValue(new URL('https://attacker.example/api/cms/usertooltips')),
    }));
    vi.stubGlobal('useRuntimeConfig', () => ({ public: { siteUrl: 'https://www.av-efi.net' } }));

    const { getAuthSession } = await import('~/server/utils/requireAuthenticatedUser');
    await getAuthSession({} as H3Event);

    expect(fetchMock).toHaveBeenCalledWith('https://www.av-efi.net/auth/session', { headers: { cookie: 'session=1' } });
  });
});
