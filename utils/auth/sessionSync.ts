const MARKER_KEY = 'auth_session_marker';
/** Held the whole session including personal data; only read once more to clean it up. */
const LEGACY_SESSION_KEY = 'auth_session';
const LOGOUT_KEY = 'auth_logout';

export interface SessionSyncOptions {
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
  /** Receives `storage` events written by other tabs. */
  events: Pick<EventTarget, 'addEventListener' | 'removeEventListener'>;
  /** Local clock in milliseconds. */
  now: () => number;
  /** Another tab stored a session; its data has to be fetched from the server. */
  onRemoteSession: () => void;
  onLogout: () => void;
}

/**
 * Keeps a marker that a session exists and mirrors session changes and logouts across tabs.
 * localStorage outlives the session and is readable by any script on the page, so the marker
 * holds only the deadline and never user data.
 */
export function createSessionSync(options: SessionSyncOptions) {
  const { storage } = options;

  function persist(session: { expiresAtLocal: number | null } | null) {
    try {
      if (session) {
        storage.setItem(MARKER_KEY, JSON.stringify({ expiresAtLocal: session.expiresAtLocal }));
      } else {
        storage.removeItem(MARKER_KEY);
      }
    } catch {
      // Storage can be unavailable (private mode, quota); the in-memory session stays authoritative.
    }
  }

  /** Whether this browser had a session that the server may still be able to renew. */
  function hasMarker(): boolean {
    try {
      return storage.getItem(MARKER_KEY) !== null;
    } catch {
      return false;
    }
  }

  /** Deletes a stored legacy session and leaves a marker, so that its owner stays logged in. */
  function removeLegacySession() {
    try {
      if (storage.getItem(LEGACY_SESSION_KEY) === null) {
        return;
      }
      storage.removeItem(LEGACY_SESSION_KEY);
      persist({ expiresAtLocal: null });
    } catch {
      // Without storage access there is nothing to clean up.
    }
  }

  function broadcastLogout() {
    try {
      storage.setItem(LOGOUT_KEY, options.now().toString());
      storage.removeItem(LOGOUT_KEY);
    } catch {
      // Other tabs notice the ended session on their next status check.
    }
  }

  function onStorage(event: Event) {
    const { key, newValue } = event as StorageEvent;
    if (!newValue) {
      return;
    }
    if (key === LOGOUT_KEY) {
      options.onLogout();
    } else if (key === MARKER_KEY) {
      options.onRemoteSession();
    }
  }

  /** Starts listening; returns the function that stops it. */
  function listen() {
    options.events.addEventListener('storage', onStorage);
    return () => options.events.removeEventListener('storage', onStorage);
  }

  return { persist, hasMarker, removeLegacySession, broadcastLogout, listen };
}
