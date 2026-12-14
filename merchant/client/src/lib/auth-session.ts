const AUTH_SESSION_KEY = "manus-cookie";
const MAX_TOKEN_LENGTH = 8192;

function isSessionToken(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= MAX_TOKEN_LENGTH && value.split(".").length === 3;
}

export function persistAuthSession(token: string): boolean {
  if (!isSessionToken(token)) return false;
  try {
    window.sessionStorage.setItem(AUTH_SESSION_KEY, token);
    return true;
  } catch {
    return false;
  }
}

export function getAuthSessionToken(): string | null {
  try {
    const token = window.sessionStorage.getItem(AUTH_SESSION_KEY);
    return isSessionToken(token) ? token : null;
  } catch {
    return null;
  }
}

export function clearAuthSession(): void {
  try {
    window.sessionStorage.removeItem(AUTH_SESSION_KEY);
  } catch {
    // The HttpOnly cookie remains the primary session when sessionStorage is unavailable.
  }
}
