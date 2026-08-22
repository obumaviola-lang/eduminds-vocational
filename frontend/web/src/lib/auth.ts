const TOKEN_KEY = 'access_token'
const ROLE_KEY = 'user_role'
const IS_ADMIN_KEY = 'user_is_admin'
const EMAIL_KEY = 'user_email'
const USERNAME_KEY = 'user_username'

export type JwtPayload = {
  sub?: string
  email?: string
  username?: string
  role?: string
  is_admin?: boolean
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function clearStoredToken(): void {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(ROLE_KEY)
  localStorage.removeItem(IS_ADMIN_KEY)
  localStorage.removeItem(EMAIL_KEY)
  localStorage.removeItem(USERNAME_KEY)
}

export function storeAuthSession(data: {
  token: string
  role?: string | null
  is_admin?: boolean | null
  email?: string | null
  username?: string | null
}): void {
  if (data.token) {
    localStorage.setItem(TOKEN_KEY, data.token)
  }
  if (data.role) {
    localStorage.setItem(ROLE_KEY, data.role.toLowerCase().trim())
  }
  if (data.is_admin !== undefined && data.is_admin !== null) {
    localStorage.setItem(IS_ADMIN_KEY, String(Boolean(data.is_admin)))
  }
  if (data.email) {
    localStorage.setItem(EMAIL_KEY, data.email.toLowerCase().trim())
  }
  if (data.username) {
    localStorage.setItem(USERNAME_KEY, data.username.toLowerCase().trim())
  }
}

export function decodeTokenPayload(token?: string | null): JwtPayload | null {
  const tokenToUse = token || getStoredToken()
  if (!tokenToUse) return null

  try {
    const parts = tokenToUse.split('.')
    if (parts.length < 2 || !parts[1]) return null
    let base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    while (base64.length % 4) {
      base64 += '='
    }
    const binaryStr = atob(base64)
    const bytes = new Uint8Array(binaryStr.length)
    for (let i = 0; i < binaryStr.length; i++) {
      bytes[i] = binaryStr.charCodeAt(i)
    }
    const decoded = new TextDecoder().decode(bytes)
    return JSON.parse(decoded) as JwtPayload
  } catch {
    try {
      const [, payload] = tokenToUse.split('.')
      if (!payload) return null
      return JSON.parse(atob(payload)) as JwtPayload
    } catch {
      return null
    }
  }
}

export function isOwnerUser(token?: string | null): boolean {
  const storedRole = (localStorage.getItem(ROLE_KEY) || '').toLowerCase().trim()
  const storedEmail = (localStorage.getItem(EMAIL_KEY) || '').toLowerCase().trim()
  const storedUsername = (localStorage.getItem(USERNAME_KEY) || '').toLowerCase().trim()

  if (storedRole === 'owner') return true
  if (
    storedEmail === 'obumaebema@gmail.com' ||
    storedEmail === 'obumaniebisu@eduminds.com' ||
    storedEmail === 'obumaniebisu@ebimobosu.onmicrosoft.com' ||
    storedEmail === 'admin@eduminds.com'
  ) {
    return true
  }
  if (storedUsername === 'obumaniebisu' || storedUsername === 'obuma' || storedUsername === 'obuma_niebisu') {
    return true
  }

  const payload = decodeTokenPayload(token)
  if (!payload) return false
  const role = (payload.role || '').toLowerCase().trim()
  const username = (payload.username || '').toLowerCase().trim()
  const email = (payload.email || payload.sub || '').toLowerCase().trim()

  if (role === 'owner') return true
  if (username === 'obumaniebisu' || username === 'obuma' || username === 'obuma_niebisu') return true
  if (
    email === 'obumaniebisu@eduminds.com' ||
    email === 'obumaniebisu@ebimobosu.onmicrosoft.com' ||
    email === 'obumaebema@gmail.com' ||
    email === 'admin@eduminds.com'
  ) {
    return true
  }
  return false
}

export function isAdminOrOwner(token?: string | null): boolean {
  if (isOwnerUser(token)) return true

  const storedIsAdmin = localStorage.getItem(IS_ADMIN_KEY)
  if (storedIsAdmin === 'true') return true

  const storedRole = (localStorage.getItem(ROLE_KEY) || '').toLowerCase().trim()
  if (storedRole === 'owner' || storedRole === 'admin' || storedRole === 'cofounder' || storedRole === 'learning architect') {
    return true
  }

  const payload = decodeTokenPayload(token)
  if (!payload) return false
  if (payload.is_admin === true) return true
  const role = (payload.role || '').toLowerCase().trim()
  return role === 'owner' || role === 'admin' || role === 'cofounder' || role === 'learning architect'
}

export function decodeRoleFromToken(token?: string | null): string {
  if (isOwnerUser(token)) return 'Owner'

  const payload = decodeTokenPayload(token)
  if (payload?.role) {
    const role = payload.role.toLowerCase().trim()
    return role.charAt(0).toUpperCase() + role.slice(1)
  }

  const storedRole = localStorage.getItem(ROLE_KEY)
  if (storedRole) {
    const role = storedRole.toLowerCase().trim()
    return role.charAt(0).toUpperCase() + role.slice(1)
  }

  const storedEmail = (localStorage.getItem(EMAIL_KEY) || '').toLowerCase().trim()
  if (storedEmail === 'obumaebema@gmail.com' || storedEmail === 'admin@eduminds.com') {
    return 'Owner'
  }

  return 'Student'
}

export function getUserIdentifier(token?: string | null): string {
  const storedUsername = localStorage.getItem(USERNAME_KEY)
  const storedEmail = localStorage.getItem(EMAIL_KEY)
  if (storedUsername) return storedUsername
  if (storedEmail) return storedEmail

  const payload = decodeTokenPayload(token)
  if (!payload) return 'User'
  return payload.username || payload.email || payload.sub || 'User'
}
