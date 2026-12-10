import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

type Handler = () => unknown;

describe('Internal API: CMS model routes', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubGlobal('defineEventHandler', <T>(fn: T) => fn);
    // The production image has no assets/ directory next to the server.
    vi.spyOn(process, 'cwd').mockReturnValue('/nonexistent');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('GET /api/cms/modeltree returns the schema tree without reading from the working directory', async () => {
    const handler = (await import('~/server/api/cms/modeltree.get')).default as unknown as Handler;
    const tree = await handler() as { path: string; children: unknown[] };

    expect(tree.path).toBeTruthy();
    expect(tree.children.length).toBeGreaterThan(0);
  });

  test('GET /api/cms/modelhints returns hints without reading from the working directory', async () => {
    const handler = (await import('~/server/api/cms/modelhints.get')).default as unknown as Handler;
    const hints = await handler() as Record<string, unknown>;

    expect(Object.keys(hints).length).toBeGreaterThan(0);
  });
});
