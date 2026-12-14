import { beforeEach, describe, expect, test, vi } from 'vitest';

type TestEvent = {
  node: {
    req: { headers?: Record<string, string>; socket: { remoteAddress: string } };
    res: { statusCode: number };
  };
};

type LogClientResponse = { success: boolean; error?: string };

describe('Internal API: /api/log/client', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  test('returns 400 contract for invalid payload', async () => {
    vi.doMock('h3', () => ({
      defineEventHandler: <T>(fn: T) => fn,
      readBody: vi.fn().mockResolvedValue({ message: '' }),
      getRequestHeader: vi.fn().mockReturnValue(undefined),
    }));
    vi.doMock('#imports', () => ({
      useNitroApp: () => ({ logger: { error: vi.fn() } }),
    }));
    vi.stubGlobal('useNitroApp', () => ({ logger: { error: vi.fn() } }));

    const handler = (await import('~/server/api/log/client.post')).default as (event: TestEvent) => Promise<LogClientResponse>;
    const event: TestEvent = { node: { req: { socket: { remoteAddress: '127.0.0.1' } }, res: { statusCode: 200 } } };
    const result = await handler(event);

    expect(event.node.res.statusCode).toBe(400);
    expect(result).toEqual({ success: false, error: 'Invalid payload' });
  });

  test('logs validated payload and returns success=true', async () => {
    const loggerErrorMock = vi.fn();
    const loggerWarnMock = vi.fn();

    vi.doMock('h3', () => ({
      defineEventHandler: <T>(fn: T) => fn,
      readBody: vi.fn().mockResolvedValue({
        message: 'Unhandled error',
        type: 'TypeError',
        url: '/search',
      }),
    }));
    vi.doMock('#imports', () => ({
      useNitroApp: () => ({ logger: { error: loggerErrorMock, warn: loggerWarnMock } }),
    }));
    vi.stubGlobal('useNitroApp', () => ({ logger: { error: loggerErrorMock, warn: loggerWarnMock } }));

    const handler = (await import('~/server/api/log/client.post')).default as (event: TestEvent) => Promise<LogClientResponse>;
    const event: TestEvent = {
      node: {
        req: { headers: { 'x-forwarded-for': '198.51.100.7, 203.0.113.42' }, socket: { remoteAddress: '127.0.0.1' } },
        res: { statusCode: 200 },
      },
    };
    const result = await handler(event);

    expect(result).toEqual({ success: true });
    expect(loggerErrorMock).toHaveBeenCalledTimes(1);
    expect(loggerErrorMock.mock.calls[0]?.[0]).toMatchObject({
      message: 'Unhandled error',
      type: 'TypeError',
      ip: '203.0.113.42',
    });
    expect(loggerWarnMock).not.toHaveBeenCalled();
  });

  test('logs item filter mismatch reports as diagnostics instead of JS errors', async () => {
    const loggerErrorMock = vi.fn();
    const loggerWarnMock = vi.fn();

    vi.doMock('h3', () => ({
      defineEventHandler: <T>(fn: T) => fn,
      readBody: vi.fn().mockResolvedValue({
        message: 'Search result contained nested items that did not match active item-level refinements',
        type: 'search-item-filter-mismatch',
        source: 'SearchListViewComp',
      }),
      getRequestHeader: vi.fn().mockReturnValue(undefined),
    }));
    vi.doMock('#imports', () => ({
      useNitroApp: () => ({ logger: { error: loggerErrorMock, warn: loggerWarnMock } }),
    }));
    vi.stubGlobal('useNitroApp', () => ({ logger: { error: loggerErrorMock, warn: loggerWarnMock } }));

    const handler = (await import('~/server/api/log/client.post')).default as (event: TestEvent) => Promise<LogClientResponse>;
    const event: TestEvent = { node: { req: { socket: { remoteAddress: '127.0.0.1' } }, res: { statusCode: 200 } } };
    const result = await handler(event);

    expect(result).toEqual({ success: true });
    expect(loggerErrorMock).not.toHaveBeenCalled();
    expect(loggerWarnMock).toHaveBeenCalledTimes(1);
    expect(loggerWarnMock.mock.calls[0]?.[0]).toMatchObject({
      type: 'search-item-filter-mismatch',
      source: 'SearchListViewComp',
      ip: '127.0.0.1',
    });
  });

  test('rejects oversized bodies and limits how often a client can report', async () => {
    vi.doMock('h3', () => ({
      defineEventHandler: <T>(fn: T) => fn,
      readBody: vi.fn().mockResolvedValue({ message: 'Unhandled error' }),
    }));
    vi.stubGlobal('useNitroApp', () => ({ logger: { error: vi.fn(), warn: vi.fn() } }));

    const handler = (await import('~/server/api/log/client.post')).default as (event: TestEvent) => Promise<LogClientResponse>;
    const createEvent = (contentLength: string): TestEvent => ({
      node: {
        req: { headers: { 'content-length': contentLength }, socket: { remoteAddress: '203.0.113.11' } },
        res: { statusCode: 200 },
      },
    });

    const oversized = createEvent(String(64 * 1024 + 1));
    await handler(oversized);
    expect(oversized.node.res.statusCode).toBe(413);

    for (let attempt = 1; attempt < 30; attempt++) await handler(createEvent('100'));

    const blocked = createEvent('100');
    await handler(blocked);
    expect(blocked.node.res.statusCode).toBe(429);
  });
});
