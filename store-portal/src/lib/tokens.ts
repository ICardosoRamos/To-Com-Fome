const ACCESS = 'store_portal_access_token';
const EMAIL = 'store_portal_user_email';

export function getAccessToken(): string | null {
  try {
    return localStorage.getItem(ACCESS);
  } catch {
    return null;
  }
}

export function setAccessToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(ACCESS, token);
    else localStorage.removeItem(ACCESS);
  } catch {
    /* ignore */
  }
}

export function getStoredUserEmail(): string | null {
  try {
    return localStorage.getItem(EMAIL);
  } catch {
    return null;
  }
}

export function setStoredUserEmail(email: string | null): void {
  try {
    if (email) localStorage.setItem(EMAIL, email);
    else localStorage.removeItem(EMAIL);
  } catch {
    /* ignore */
  }
}
