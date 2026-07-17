const TOKEN_KEY = 'access_token'

type JwtPayload = {
  role?: string
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function clearStoredToken() {
  localStorage.removeItem(TOKEN_KEY)
}

export function decodeRoleFromToken(token: string) {
  try {
    const [, payload] = token.split('.')
    if (!payload) {
      return 'Unknown'
    }

    const decodedPayload = JSON.parse(atob(payload)) as JwtPayload
    const role = decodedPayload.role ?? 'Unknown'
    return role.charAt(0).toUpperCase() + role.slice(1)
  } catch {
    return 'Unknown'
  }
}
