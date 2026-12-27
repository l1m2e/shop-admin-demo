import type { AuthUser } from '@/gen/types'

const TOKEN_KEY = 'shop_admin_token'
const USER_KEY = 'shop_admin_user'

/** The stored bearer token, or `null` when signed out. */
export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

/** Whether a token is stored. The router guard and the API client decide "signed in" from this. */
export function isAuthenticated(): boolean {
  return getToken() !== null
}

/** Persists the token and the signed-in user returned by `POST /api/auth/login`. */
export function setSession(token: string, user: AuthUser): void {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

/** Removes the token and user. Called on logout and by the 401 response handler. */
export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

/** The signed-in user stored at login, or `null` when no session is stored. */
export function currentUser(): AuthUser | null {
  const raw = localStorage.getItem(USER_KEY)
  if (raw === null) {
    return null
  }
  try {
    return JSON.parse(raw) as AuthUser
  } catch {
    // Only setSession writes this key with valid JSON; a parse failure means the entry was
    // edited outside the app, which is treated as signed out.
    return null
  }
}
