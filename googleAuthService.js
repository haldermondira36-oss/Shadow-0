/**
 * ASCEND — GOOGLE AUTHENTICATION SERVICE
 * Real integration with Google Identity Services (GIS) for Sign-In With
 * Google. Requires window.ASCEND_GOOGLE_CLIENT_ID to be set to a real
 * OAuth 2.0 Web Client ID from the Google Cloud Console — this file never
 * fabricates a signed-in session.
 *
 * Security note: the ID token returned by Google is decoded here ONLY for
 * immediate UI display (name/email/picture). That decode is NOT a
 * signature verification. Before trusting this identity for anything
 * sensitive (e.g. associating cloud-synced progress with an account), the
 * token must be verified server-side — see syncService.js, which forwards
 * the raw token to the backend for exactly that purpose. The token itself
 * is kept in memory only (never persisted to IndexedDB) and is cleared on
 * reload, matching a short-lived session model.
 */

const GIS_SRC = 'https://accounts.google.com/gsi/client';

let loadPromise = null;
let currentIdToken = null;

function loadGisScript() {
  if (loadPromise) return loadPromise;

  loadPromise = new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = GIS_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Google Identity Services (offline or blocked).'));
    document.head.appendChild(script);
  });

  return loadPromise;
}

/** Client-side JWT payload decode for display purposes only (see module docstring). */
function decodeIdTokenPayload(token) {
  const payload = token.split('.')[1];
  const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
  const json = decodeURIComponent(
    atob(base64)
      .split('')
      .map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`)
      .join(''),
  );
  return JSON.parse(json);
}

function credentialFromResponse(response) {
  const claims = decodeIdTokenPayload(response.credential);
  return {
    idToken: response.credential,
    googleId: claims.sub,
    email: claims.email,
    name: claims.name,
    picture: claims.picture,
  };
}

export const googleAuthService = {
  isConfigured() {
    return typeof window !== 'undefined' && Boolean(window.ASCEND_GOOGLE_CLIENT_ID);
  },

  /** In-memory only — cleared on page reload by design. */
  getIdToken() {
    return currentIdToken;
  },

  setIdToken(token) {
    currentIdToken = token;
  },

  clearIdToken() {
    currentIdToken = null;
  },

  /**
   * Loads the GIS SDK and renders a real "Sign in with Google" button into
   * `container`. onCredential(credential) fires once the user completes
   * sign-in. Throws if not configured or if the script fails to load
   * (e.g. no network, or Google is blocked) — callers should catch this
   * and show an honest unavailable state rather than a fake button.
   */
  async renderButton(container, onCredential) {
    if (!this.isConfigured()) {
      throw new Error('Google Sign-In is not configured (window.ASCEND_GOOGLE_CLIENT_ID is not set).');
    }
    await loadGisScript();

    window.google.accounts.id.initialize({
      client_id: window.ASCEND_GOOGLE_CLIENT_ID,
      auto_select: false,
      callback: (response) => {
        const credential = credentialFromResponse(response);
        currentIdToken = credential.idToken;
        onCredential(credential);
      },
    });

    window.google.accounts.id.renderButton(container, {
      theme: 'filled_black',
      size: 'large',
      shape: 'pill',
      text: 'signin_with',
      width: 260,
    });
  },

  signOut() {
    currentIdToken = null;
    if (window.google?.accounts?.id) {
      window.google.accounts.id.disableAutoSelect();
    }
  },
};
