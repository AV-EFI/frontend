import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { ref } from 'vue';
import { createAuthService } from '~/utils/auth/authService';
import type { AuthClient } from '~/utils/auth/authClient';
import { isAuthenticatedSession, normalizeSession } from '~/utils/auth/session';
import type { AuthSession } from '~/utils/auth/types';

const START = new Date('2026-01-01T00:00:00Z');

function httpError(statusCode: number) {
  return Object.assign(new Error(`HTTP ${statusCode}`), { statusCode });
}

function sessionInfo(overrides: Record<string, unknown> = {}) {
  return {
    authenticated: true,
    user: { name: 'Test', orgid: 'org-1' },
    scopes: [],
    audience: null,
    server_time: 1_000_000,
    expires_at: 1_000_300,
    ...overrides,
  };
}

function fakeStorage(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
}

function setup(options: { storage?: ReturnType<typeof fakeStorage>; onProtectedRoute?: boolean; browser?: boolean } = {}) {
  const client = {
    getSession: vi.fn(async () => sessionInfo()),
    refresh: vi.fn(async () => sessionInfo()),
    signOut: vi.fn(async () => undefined),
    forgetCsrfToken: vi.fn(),
  };
  const events = new EventTarget();
  const storage = options.storage ?? fakeStorage();
  const goHome = vi.fn();
  const redirect = vi.fn();
  const session = ref<AuthSession | null>(null);
  const service = createAuthService({
    client: client as unknown as AuthClient,
    session,
    signInUrl: '/auth/signin/academiccloud',
    redirect,
    navigation: { goHome, isOnProtectedRoute: () => options.onProtectedRoute ?? true },
    browser: options.browser === false ? undefined : { storage, events },
  });
  return { client, events, storage, goHome, redirect, session, service };
}

function dispatchStorage(events: EventTarget, key: string, newValue: string | null) {
  events.dispatchEvent(Object.assign(new Event('storage'), { key, newValue }));
}

describe('session mapping', () => {
  test('anchors the deadline to the local clock using server_time', () => {
    const session = normalizeSession(sessionInfo({ server_time: 5, expires_at: 305 }), 2_000);

    expect(session?.expiresAtLocal).toBe(2_300);
    expect(session?.user?.institution).toBe('org-1');
  });

  test('treats a logged-out response as no session', () => {
    expect(normalizeSession({ authenticated: false, server_time: 5 }, 0)).toBeNull();
    expect(isAuthenticatedSession({ authenticated: false })).toBe(false);
  });

  test('falls back to the user when the authenticated flag is missing', () => {
    expect(isAuthenticatedSession({ user: { name: 'x' } })).toBe(true);
    expect(isAuthenticatedSession({})).toBe(false);
    expect(isAuthenticatedSession(null)).toBe(false);
  });

});

describe('auth service', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(START);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('stores only a marker without user data and removes it on logout', async () => {
    const { service, storage, client } = setup();
    client.getSession.mockResolvedValue(sessionInfo({
      user: { name: 'Ada Example', email: 'ada@example.org', orgid: 'org-1', sub: 'id-123' },
      scopes: ['scope-a'],
    }) as never);

    await service.getSession();

    expect([...storage.items.keys()]).toEqual(['auth_session_marker']);
    expect(JSON.parse(storage.items.get('auth_session_marker') as string))
      .toEqual({ expiresAtLocal: START.getTime() / 1000 + 300 });
    expect(service.data.value?.user?.email).toBe('ada@example.org');

    await service.signOut();
    expect(service.isAuthenticated.value).toBe(false);
    expect(storage.items.size).toBe(0);
  });

  test('polling never calls refresh', async () => {
    const { service, client } = setup();

    await service.startSessionPolling();
    await vi.advanceTimersByTimeAsync(1_000_000);
    service.stopSessionPolling();

    expect(client.refresh).not.toHaveBeenCalled();
    expect(client.getSession.mock.calls.length).toBeGreaterThan(1);
  });

  test('checks the session again shortly after the computed deadline', async () => {
    const { service, client } = setup();

    await service.startSessionPolling();
    expect(client.getSession).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(299_000);
    expect(client.getSession).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(3_000);
    expect(client.getSession).toHaveBeenCalledTimes(2);
    service.stopSessionPolling();
  });

  test('stops polling while the server reports a refreshable session past its deadline', async () => {
    const { service, client } = setup();
    client.getSession.mockResolvedValue(sessionInfo({ server_time: 1_000_000, expires_at: 999_990 }) as never);

    await service.startSessionPolling();
    await vi.advanceTimersByTimeAsync(300_000);
    service.stopSessionPolling();

    expect(client.getSession).toHaveBeenCalledTimes(1);
    expect(service.isAuthenticated.value).toBe(true);
  });

  test('the deadline check never refreshes: an idle session is only marked expired', async () => {
    const { service, client, goHome } = setup();
    await service.startSessionPolling();
    client.getSession.mockResolvedValue({ authenticated: false, server_time: 1 } as never);

    await vi.advanceTimersByTimeAsync(303_000);
    await vi.advanceTimersByTimeAsync(3_600_000);

    expect(client.refresh).not.toHaveBeenCalled();
    expect(client.getSession).toHaveBeenCalledTimes(2);
    expect(service.sessionExpired.value).toBe(true);
    expect(service.isAuthenticated.value).toBe(true);
    expect(goHome).not.toHaveBeenCalled();
    service.stopSessionPolling();
  });

  test('a rejected status check marks the session expired without refreshing', async () => {
    const { service, client } = setup();
    await service.getSession();
    client.getSession.mockRejectedValueOnce(httpError(401));

    await service.getSession();

    expect(client.refresh).not.toHaveBeenCalled();
    expect(service.sessionExpired.value).toBe(true);
  });

  test('activity renews a session that was marked expired', async () => {
    const { service, client, events } = setup();
    await service.startSessionPolling();
    client.getSession.mockResolvedValue({ authenticated: false, server_time: 1 } as never);
    await vi.advanceTimersByTimeAsync(303_000);
    expect(service.sessionExpired.value).toBe(true);

    events.dispatchEvent(new Event('click'));
    await vi.advanceTimersByTimeAsync(0);

    expect(client.refresh).toHaveBeenCalledTimes(1);
    expect(service.sessionExpired.value).toBe(false);
    expect(service.isAuthenticated.value).toBe(true);
    service.stopSessionPolling();
  });

  test('activity after expiry ends the session when the refresh is rejected', async () => {
    const { service, client, events, goHome } = setup();
    await service.startSessionPolling();
    client.getSession.mockResolvedValue({ authenticated: false, server_time: 1 } as never);
    await vi.advanceTimersByTimeAsync(303_000);
    client.refresh.mockRejectedValueOnce(httpError(401));

    events.dispatchEvent(new Event('click'));
    await vi.advanceTimersByTimeAsync(0);

    expect(service.data.value).toBeNull();
    expect(service.sessionExpired.value).toBe(false);
    expect(goHome).toHaveBeenCalledTimes(1);
  });

  test('keeps the session on transient status check failures and retries', async () => {
    const { service, client } = setup();
    await service.startSessionPolling();
    client.getSession.mockRejectedValueOnce(httpError(503));
    await vi.advanceTimersByTimeAsync(302_000);

    expect(service.isAuthenticated.value).toBe(true);
    await vi.advanceTimersByTimeAsync(61_000);
    expect(client.getSession).toHaveBeenCalledTimes(3);
    service.stopSessionPolling();
  });

  test('activity before the reported deadline does not refresh', async () => {
    const { service, client, events } = setup();
    await service.startSessionPolling();

    events.dispatchEvent(new Event('mousemove'));
    await vi.advanceTimersByTimeAsync(250_000);
    events.dispatchEvent(new Event('click'));
    await vi.advanceTimersByTimeAsync(0);

    expect(client.refresh).not.toHaveBeenCalled();
    service.stopSessionPolling();
  });

  test('first activity after the deadline refreshes once and renews the deadline', async () => {
    const { service, client, events } = setup();
    client.getSession.mockResolvedValue(sessionInfo({ server_time: 1_000_000, expires_at: 1_000_300 }) as never);
    await service.startSessionPolling();
    await vi.advanceTimersByTimeAsync(301_000);

    events.dispatchEvent(new Event('mousemove'));
    events.dispatchEvent(new Event('keydown'));
    await vi.advanceTimersByTimeAsync(0);
    expect(client.refresh).toHaveBeenCalledTimes(1);

    events.dispatchEvent(new Event('click'));
    await vi.advanceTimersByTimeAsync(0);
    expect(client.refresh).toHaveBeenCalledTimes(1);
    service.stopSessionPolling();
  });

  test('ignores activity while logged out or after polling stopped', async () => {
    const { service, client, events } = setup();
    client.getSession.mockResolvedValue({ authenticated: false, server_time: 1 } as never);
    await service.startSessionPolling();
    events.dispatchEvent(new Event('click'));
    await vi.advanceTimersByTimeAsync(0);

    client.getSession.mockResolvedValue(sessionInfo());
    await service.getSession();
    service.stopSessionPolling();
    events.dispatchEvent(new Event('click'));
    await vi.advanceTimersByTimeAsync(0);

    expect(client.refresh).not.toHaveBeenCalled();
  });

  test('a rejected refresh clears local state, stops polling and leaves protected routes', async () => {
    const { service, client, events, goHome, storage } = setup();
    await service.startSessionPolling();
    client.getSession.mockResolvedValue(sessionInfo({ server_time: 1_000_000, expires_at: 999_990 }) as never);
    await service.getSession();
    client.refresh.mockRejectedValueOnce(httpError(401));

    events.dispatchEvent(new Event('click'));
    await vi.advanceTimersByTimeAsync(0);

    expect(service.data.value).toBeNull();
    expect(storage.items.has('auth_session_marker')).toBe(false);
    expect(client.forgetCsrfToken).toHaveBeenCalled();
    expect(goHome).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1_000_000);
    expect(client.getSession).toHaveBeenCalledTimes(2);
  });

  test('a transient refresh failure keeps the session', async () => {
    const { service, client } = setup();
    await service.getSession();
    client.refresh.mockRejectedValueOnce(httpError(503));

    await service.refreshSession();

    expect(service.isAuthenticated.value).toBe(true);
  });

  test('recovering a session refreshes once when the status check finds no session', async () => {
    const { service, client } = setup();
    client.getSession.mockResolvedValue({ authenticated: false, server_time: 1 } as never);

    await service.recoverSession();

    expect(client.refresh).toHaveBeenCalledTimes(1);
    expect(service.isAuthenticated.value).toBe(true);
    service.stopSessionPolling();
  });

  test('recovering a session does not refresh when the status check is valid', async () => {
    const { service, client } = setup();

    await service.recoverSession();

    expect(client.refresh).not.toHaveBeenCalled();
    expect(service.isAuthenticated.value).toBe(true);
    service.stopSessionPolling();
  });

  test('recovering a session stays logged out when the refresh is rejected', async () => {
    const { service, client, goHome } = setup();
    client.getSession.mockResolvedValue({ authenticated: false, server_time: 1 } as never);
    client.refresh.mockRejectedValueOnce(httpError(401));

    await service.recoverSession();

    expect(service.data.value).toBeNull();
    expect(goHome).not.toHaveBeenCalled();
  });

  test('sign-out clears state, notifies other tabs and navigates even if the request fails', async () => {
    const { service, client, goHome, storage } = setup();
    await service.getSession();
    client.signOut.mockRejectedValueOnce(httpError(500));

    await service.signOut();

    expect(client.signOut).toHaveBeenCalledTimes(1);
    expect(service.data.value).toBeNull();
    expect(storage.items.has('auth_session_marker')).toBe(false);
    expect(goHome).toHaveBeenCalledTimes(1);
  });

  function markedStorage() {
    return fakeStorage({ auth_session_marker: JSON.stringify({ expiresAtLocal: START.getTime() / 1000 - 5 }) });
  }

  const loggedOut = { authenticated: false, server_time: 1 } as never;

  test('replaces a stored legacy session with a marker without user data', () => {
    const storage = fakeStorage({
      auth_session: JSON.stringify({ ...sessionInfo(), user: { email: 'ada@example.org' } }),
    });
    const { service } = setup({ storage });

    service.init();

    expect([...storage.items]).toEqual([['auth_session_marker', '{"expiresAtLocal":null}']]);
    expect(service.data.value).toBeNull();
  });

  test('creates no marker when there is no legacy session', () => {
    const { service, storage } = setup();

    service.init();

    expect(storage.items.size).toBe(0);
  });

  test('a reload loads the session from the server without refreshing a valid one', async () => {
    const { service, client } = setup({ storage: markedStorage() });
    service.init();

    await service.startSessionPolling();

    expect(client.getSession).toHaveBeenCalledTimes(1);
    expect(client.refresh).not.toHaveBeenCalled();
    expect(service.isAuthenticated.value).toBe(true);
    service.stopSessionPolling();
  });

  test.each([
    ['reports no session', { authenticated: false, server_time: 1 }],
    ['reports a session past its deadline', sessionInfo({ expires_at: 999_990 })],
  ])('a reload with a marker refreshes once when the server %s', async (_case, status) => {
    const { service, client, storage } = setup({ storage: markedStorage() });
    client.getSession.mockResolvedValue(status as never);
    service.init();

    await service.startSessionPolling();

    expect(client.refresh).toHaveBeenCalledTimes(1);
    expect(service.isAuthenticated.value).toBe(true);
    expect(service.sessionExpired.value).toBe(false);
    expect(JSON.parse(storage.items.get('auth_session_marker') as string).expiresAtLocal)
      .toBeGreaterThan(START.getTime() / 1000);
    service.stopSessionPolling();
  });

  test('a reload removes the marker when the refresh is rejected', async () => {
    const { service, client, storage, goHome } = setup({ storage: markedStorage() });
    client.getSession.mockResolvedValue(loggedOut);
    client.refresh.mockRejectedValueOnce(httpError(401));
    service.init();

    await service.startSessionPolling();

    expect(service.data.value).toBeNull();
    expect(storage.items.has('auth_session_marker')).toBe(false);
    expect(goHome).not.toHaveBeenCalled();
    service.stopSessionPolling();
  });

  test('a visitor without a marker is never refreshed on load', async () => {
    const { service, client } = setup();
    client.getSession.mockResolvedValue(loggedOut);
    service.init();

    await service.startSessionPolling();

    expect(client.refresh).not.toHaveBeenCalled();
    service.stopSessionPolling();
  });

  test('keeps the marker while the server is unreachable and recovers on retry', async () => {
    const { service, client, storage } = setup({ storage: markedStorage() });
    client.getSession.mockRejectedValueOnce(httpError(503));
    client.refresh.mockRejectedValueOnce(httpError(503));
    service.init();

    await service.startSessionPolling();
    expect(service.data.value).toBeNull();
    expect(storage.items.has('auth_session_marker')).toBe(true);

    await vi.advanceTimersByTimeAsync(61_000);
    expect(service.isAuthenticated.value).toBe(true);
    service.stopSessionPolling();
  });

  test('a status check without a session keeps the marker for a later refresh', async () => {
    const { service, client, storage } = setup({ storage: markedStorage() });
    client.getSession.mockResolvedValue(loggedOut);

    await service.getSession();

    expect(storage.items.has('auth_session_marker')).toBe(true);
  });

  test('a route guard and a reload running together refresh only once', async () => {
    const { service, client } = setup({ storage: markedStorage() });
    client.getSession.mockResolvedValue(loggedOut);
    service.init();

    await Promise.all([service.recoverSession(), service.startSessionPolling()]);

    expect(client.getSession).toHaveBeenCalledTimes(1);
    expect(client.refresh).toHaveBeenCalledTimes(1);
    service.stopSessionPolling();
  });

  test('fetches a session stored by another tab without refreshing or writing the marker', async () => {
    const { service, client, events, storage } = setup();
    const setItem = vi.spyOn(storage, 'setItem');
    service.init();

    dispatchStorage(events, 'auth_session_marker', '{"expiresAtLocal":1}');
    await vi.advanceTimersByTimeAsync(0);

    expect(service.isAuthenticated.value).toBe(true);
    expect(client.getSession).toHaveBeenCalledTimes(1);
    expect(client.refresh).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
  });

  test('follows a logout made in another tab', async () => {
    const { service, events, goHome } = setup();
    service.init();
    await service.getSession();

    dispatchStorage(events, 'auth_logout', '123');

    expect(service.data.value).toBeNull();
    expect(goHome).toHaveBeenCalledTimes(1);
  });

  test('ignores the removal half of the logout broadcast', () => {
    const { service, events, goHome } = setup();
    service.init();

    dispatchStorage(events, 'auth_logout', null);

    expect(goHome).not.toHaveBeenCalled();
  });

  test('works as a passive instance without browser collaborators', async () => {
    const { service, client } = setup({ browser: false });

    service.init();
    await service.startSessionPolling();

    expect(client.getSession).toHaveBeenCalledTimes(1);
    expect(service.isAuthenticated.value).toBe(true);
  });

  test('sign-in redirects to the configured endpoint', () => {
    const { service, redirect } = setup();

    service.signIn();

    expect(redirect).toHaveBeenCalledWith('/auth/signin/academiccloud');
  });
});
