'use client';

/**
 * Browser side of casino sessions. The session itself is an httpOnly cookie the server sets at
 * login, so it is sent automatically with same-origin fetches and never readable from JS.
 *
 * The `playin_*` localStorage keys are UI hints only (show the logged-in shell, display name).
 * No API trusts them: every request is identified by the cookie.
 */

const LOCAL_KEYS = ['playin_auth', 'playin_user_id', 'playin_role'];

/** Forgets the local UI state for a session the server no longer accepts. */
export function clearLocalSession(): void {
  try {
    for (const k of LOCAL_KEYS) localStorage.removeItem(k);
    sessionStorage.removeItem('playin_session_active');
    window.dispatchEvent(new Event('playin_auth_changed'));
  } catch {}
}

/** Ends the server session and clears local state, then goes to the home page. */
export async function logout(): Promise<void> {
  try {
    await fetch('/api/casino/auth', { method: 'DELETE' });
  } catch {}
  clearLocalSession();
  try {
    sessionStorage.removeItem('playin_intro_seen');
  } catch {}
  window.location.href = '/';
}
