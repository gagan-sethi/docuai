/**
 * API base URL helper.
 * In production, calls go to the external Express API server on AWS.
 * In development, falls back to a local API server or the same Next.js host.
 */
const CONFIGURED_API_URL = process.env.NEXT_PUBLIC_API_URL?.trim() || "";

/**
 * Fail loudly when the API host is missing from a production build.
 *
 * NEXT_PUBLIC_* values are inlined at build time. With this unset the base
 * URL compiled to "", every apiUrl() produced a same-origin path, and the
 * portal quietly 404'd against its own domain instead of reaching the API —
 * a silent failure that looks like a broken backend.
 *
 * The throw is server-side only, so it surfaces during `next build` and
 * fails the deployment rather than white-screening a visitor's browser.
 * In the browser we log instead, which keeps an already-deployed app usable
 * while still making the cause obvious in the console.
 */
if (process.env.NODE_ENV === "production" && !CONFIGURED_API_URL) {
  const message =
    "NEXT_PUBLIC_API_URL is not set. API calls would resolve against this " +
    "app's own origin and return 404. Set it in the deployment environment " +
    "and rebuild — it is read at build time, not at runtime.";
  if (typeof window === "undefined") throw new Error(message);
  console.error(`[api] ${message}`);
}

export const API_BASE_URL = CONFIGURED_API_URL;
/**
 * Build a full API URL.
 * Usage: apiUrl("/api/auth/login") → "https://your-api.com/api/auth/login"
 */
export function apiUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}

/**
 * Bearer-token session management.
 *
 * R3-25: Never persist raw session JWT in permanent localStorage.
 * The server's HttpOnly cookie is the session. A token is kept, in memory and
 * tab-scoped sessionStorage, only where the browser blocks that cookie (see
 * establishSession) and while an admin views as a customer.
 */
const AUTH_TOKEN_KEY = "docuai_auth_token"; // legacy key purged on load
const AUTH_SESSION_KEY = "docuai_session_token";

let inMemoryAuthToken: string | null = null;

export function setAuthToken(token: string | undefined | null): void {
  inMemoryAuthToken = token || null;
  if (typeof window === "undefined") return;
  try {
    // Purge legacy persistent localStorage token to prevent script exfiltration
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
    if (token) {
      window.sessionStorage.setItem(AUTH_SESSION_KEY, token);
    } else {
      window.sessionStorage.removeItem(AUTH_SESSION_KEY);
    }
  } catch {
    /* storage unavailable in private mode quota — in-memory and cookie auth still applies */
  }
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return inMemoryAuthToken;
  try {
    // 1. If an impersonate_token is in the URL, pick it up synchronously
    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get("impersonate_token");
    if (urlToken) {
      inMemoryAuthToken = urlToken;
      try {
        window.sessionStorage.setItem(AUTH_SESSION_KEY, urlToken);
        window.localStorage.removeItem(AUTH_TOKEN_KEY);
      } catch {}
      return urlToken;
    }

    // 2. Return in-memory token if active
    if (inMemoryAuthToken) return inMemoryAuthToken;

    // 3. Fallback to tab-scoped sessionStorage
    const sessionToken = window.sessionStorage.getItem(AUTH_SESSION_KEY);
    if (sessionToken) {
      inMemoryAuthToken = sessionToken;
      return sessionToken;
    }

    // 4. Ensure legacy plain localStorage key is purged
    if (window.localStorage.getItem(AUTH_TOKEN_KEY)) {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
    }
    return null;
  } catch {
    return inMemoryAuthToken;
  }
}

/**
 * Finish a sign-in (R3-25).
 *
 * The server has set an HttpOnly cookie that page scripts cannot read. If the
 * browser sends it back, the token is dropped and never stored. Browsers that
 * block the cookie, because the API is on another site, still need the token
 * in this tab; that ends once the API shares the portal's domain.
 */
export async function establishSession(token: string | undefined | null): Promise<void> {
  markSignedIn(true);
  let cookieWorks = false;
  try {
    // Plain fetch: apiFetch would attach a token and hide a blocked cookie.
    const res = await fetch(apiUrl("/api/auth/me"), { credentials: "include", cache: "no-store" });
    const user = res.ok ? (await res.json())?.user : null;
    // The cookie must be for this sign-in, not one left by another account.
    cookieWorks = Boolean(user?._id) && (!token || String(user._id) === tokenUserId(token));
  } catch {
    /* offline or blocked: keep the token */
  }
  setAuthToken(cookieWorks ? null : token);
}

function tokenUserId(token: string): string | null {
  try {
    const body = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(body)).userId || null;
  } catch {
    return null;
  }
}

/** Not a secret: only remembers that someone signed in, to word public pages. */
const SIGNED_IN_KEY = "invonix.signedIn";

function markSignedIn(value: boolean): void {
  try {
    if (value) window.localStorage.setItem(SIGNED_IN_KEY, "1");
    else window.localStorage.removeItem(SIGNED_IN_KEY);
  } catch {
    /* storage unavailable */
  }
}

export function isSignedIn(): boolean {
  if (typeof window === "undefined") return false;
  if (getAuthToken()) return true;
  try {
    return window.localStorage.getItem(SIGNED_IN_KEY) === "1";
  } catch {
    return false;
  }
}

export function clearAuthToken(): void {
  inMemoryAuthToken = null;
  if (typeof window === "undefined") return;
  markSignedIn(false);
  try {
    window.sessionStorage.removeItem(AUTH_SESSION_KEY);
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
    document.cookie = "docuai_token=; path=/; max-age=0; SameSite=Lax";
    // Purge any upload batch keys and cached items so they do not leak across users
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (
        key &&
        (key.startsWith("docuai.uploadBatches") ||
          key.startsWith("docuai_") ||
          key === "docuai.uploadBatches")
      ) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((k) => window.localStorage.removeItem(k));
  } catch { /* ignore */ }
}

/**
 * fetch() with credentials and the Bearer fallback attached.
 * Same signature as fetch so call sites can switch mechanically.
 */
export function apiFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const token = getAuthToken();
  const headers = new Headers(init.headers);
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return fetch(input, {
    credentials: "include",
    ...init,
    headers,
  });
}

let currentUserRequest: Promise<Response> | null = null;

/**
 * GET /api/auth/me, shared by callers that ask at the same time. The sidebar,
 * the top bar and the page each need the user on load, which used to send the
 * same request three times. Nothing is cached once the answer arrives.
 */
export async function fetchCurrentUser(): Promise<Response> {
  currentUserRequest ??= apiFetch(apiUrl("/api/auth/me")).finally(() => {
    currentUserRequest = null;
  });
  return (await currentUserRequest).clone();
}

/**
 * Download an authenticated file (exports, Excel views).
 * window.open() cannot carry the Authorization header, so cookie-blocked
 * browsers received 401 pages instead of files. Fetch the blob with auth
 * and trigger the download from an object URL instead.
 */
export async function downloadApiFile(url: string, fallbackName = "download"): Promise<void> {
  const res = await apiFetch(url);
  if (await handleUnauthorized(res)) return;
  if (!res.ok) throw new Error(`Download failed (${res.status})`);

  const disposition = res.headers.get("Content-Disposition") || "";
  const fileName = dispositionFileName(disposition) || fallbackName;

  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}

/**
 * Fetch an authenticated binary resource (PDF, image) as a same-origin Blob URL.
 * Used for inline previews and new-tab opening when cookies are cross-origin.
 */
export async function fetchApiBlobUrl(url: string, signal?: AbortSignal): Promise<string> {
  const res = await apiFetch(url, { signal });
  if (await handleUnauthorized(res)) {
    throw new Error("Unauthorized");
  }
  if (!res.ok) {
    throw new Error(`Preview failed (${res.status})`);
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

/**
 * Open an authenticated document preview in a new browser tab.
 * Opens the tab synchronously on click so popup blockers do not intercept it,
 * then navigates to the authenticated Blob URL.
 */
export async function openApiFile(url: string): Promise<void> {
  const popup = typeof window !== "undefined" ? window.open("", "_blank") : null;
  if (popup) {
    popup.opener = null;
  }
  try {
    const objectUrl = await fetchApiBlobUrl(url);
    if (popup && !popup.closed) {
      popup.location.href = objectUrl;
    } else if (typeof window !== "undefined") {
      window.open(objectUrl, "_blank", "noopener,noreferrer");
    }
    if (typeof window !== "undefined") {
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    }
  } catch (err) {
    if (popup && !popup.closed) {
      popup.close();
    }
    throw err;
  }
}

export const handleUnauthorized = async (res: Response) => {
  if (res.status === 401) {
    clearAuthToken();
    try {
      await apiFetch(apiUrl("/api/auth/logout"), {
        method: "POST",
        credentials: "include",
      });
    } catch {}

    window.location.href = "/login";
    return true;
  }

  return false;
};

/** The file name in a Content-Disposition header, in its own script when it has one. */
export function dispositionFileName(disposition: string): string | undefined {
  const encoded = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  if (encoded) {
    try {
      return decodeURIComponent(encoded);
    } catch { /* fall back to the plain name */ }
  }
  return disposition.match(/filename="?([^";]+)"?/i)?.[1];
}
