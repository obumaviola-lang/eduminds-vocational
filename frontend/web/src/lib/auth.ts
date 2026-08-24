const TOKEN_KEY = 'access_token'
const ROLE_KEY = 'user_role'
const IS_ADMIN_KEY = 'user_is_admin'
const EMAIL_KEY = 'user_email'
const USERNAME_KEY = 'user_username'
const ROLE_OVERRIDE_KEY = 'eduminds_role_override_view'

export type JwtPayload = {
  sub?: string
  email?: string
  username?: string
  role?: string
  is_admin?: boolean
}

export type RoleViewTier = 'founder' | 'cofounder' | 'student'

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function clearStoredToken(): void {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(ROLE_KEY)
  localStorage.removeItem(IS_ADMIN_KEY)
  localStorage.removeItem(EMAIL_KEY)
  localStorage.removeItem(USERNAME_KEY)
  localStorage.removeItem(ROLE_OVERRIDE_KEY)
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

// ── Role Override State Management ──────────────────────────────────────────

export function getRoleOverrideView(): RoleViewTier | null {
  const raw = localStorage.getItem(ROLE_OVERRIDE_KEY)
  if (raw === 'founder' || raw === 'cofounder' || raw === 'student') {
    return raw
  }
  return null
}

export function setRoleOverrideView(view: RoleViewTier | null): void {
  if (view) {
    localStorage.setItem(ROLE_OVERRIDE_KEY, view)
  } else {
    localStorage.removeItem(ROLE_OVERRIDE_KEY)
  }
  window.dispatchEvent(new CustomEvent('eduminds:role-override-changed', { detail: view }))
}

export function resetRoleOverrideView(): void {
  setRoleOverrideView(null)
}

// ── Actual Underlying User Tier (Ignoring Overrides) ────────────────────────

export function getActualUserTier(token?: string | null): RoleViewTier {
  const storedRole = (localStorage.getItem(ROLE_KEY) || '').toLowerCase().trim()
  const storedEmail = (localStorage.getItem(EMAIL_KEY) || '').toLowerCase().trim()
  const storedUsername = (localStorage.getItem(USERNAME_KEY) || '').toLowerCase().trim()

  if (
    storedRole === 'owner' ||
    storedEmail === 'obumaebema@gmail.com' ||
    storedEmail === 'obumaniebisu@eduminds.com' ||
    storedEmail === 'obumaniebisu@ebimobosu.onmicrosoft.com' ||
    storedEmail === 'admin@eduminds.com' ||
    storedUsername === 'obumaniebisu' ||
    storedUsername === 'obuma' ||
    storedUsername === 'obuma_niebisu'
  ) {
    return 'founder'
  }

  const payload = decodeTokenPayload(token)
  if (payload) {
    const role = (payload.role || '').toLowerCase().trim()
    const username = (payload.username || '').toLowerCase().trim()
    const email = (payload.email || payload.sub || '').toLowerCase().trim()

    if (
      role === 'owner' ||
      username === 'obumaniebisu' ||
      username === 'obuma' ||
      username === 'obuma_niebisu' ||
      email === 'obumaebema@gmail.com' ||
      email === 'obumaniebisu@eduminds.com' ||
      email === 'admin@eduminds.com'
    ) {
      return 'founder'
    }

    if (role === 'cofounder' || role === 'admin' || role === 'learning architect') {
      return 'cofounder'
    }
  }

  if (storedRole === 'cofounder' || storedRole === 'admin' || storedRole === 'learning architect') {
    return 'cofounder'
  }

  return 'student'
}

export function isActualExecutiveOrOwner(token?: string | null): boolean {
  const tier = getActualUserTier(token)
  return tier === 'founder' || tier === 'cofounder'
}

// ── Effective Tier & Role Helpers (Respecting Active Overrides) ─────────────

export function isOwnerUser(token?: string | null): boolean {
  const override = getRoleOverrideView()
  if (override === 'founder') return true
  if (override === 'cofounder' || override === 'student') return false

  return getActualUserTier(token) === 'founder'
}

export function isAdminOrOwner(token?: string | null): boolean {
  const override = getRoleOverrideView()
  if (override === 'founder' || override === 'cofounder') return true
  if (override === 'student') return false

  const actualTier = getActualUserTier(token)
  if (actualTier === 'founder' || actualTier === 'cofounder') return true

  const storedIsAdmin = localStorage.getItem(IS_ADMIN_KEY)
  return storedIsAdmin === 'true'
}

export function decodeRoleFromToken(token?: string | null): string {
  const override = getRoleOverrideView()
  if (override === 'founder') return 'Owner'
  if (override === 'cofounder') return 'Co-Founder'
  if (override === 'student') return 'Student'

  const actualTier = getActualUserTier(token)
  if (actualTier === 'founder') return 'Owner'
  if (actualTier === 'cofounder') return 'Co-Founder'
  return 'Student'
}

export function isFounderTier(token?: string | null): boolean {
  const override = getRoleOverrideView()
  if (override) return override === 'founder'
  return getActualUserTier(token) === 'founder'
}

export function isCoFounderTier(token?: string | null): boolean {
  const override = getRoleOverrideView()
  if (override) return override === 'cofounder'
  return getActualUserTier(token) === 'cofounder'
}

export function isExecutiveTier(token?: string | null): boolean {
  const override = getRoleOverrideView()
  if (override) return override === 'founder' || override === 'cofounder'
  const actualTier = getActualUserTier(token)
  return actualTier === 'founder' || actualTier === 'cofounder'
}

export function isStudentTier(token?: string | null): boolean {
  const override = getRoleOverrideView()
  if (override) return override === 'student'
  return getActualUserTier(token) === 'student'
}

export function getUserTier(token?: string | null): RoleViewTier {
  const override = getRoleOverrideView()
  if (override) return override
  return getActualUserTier(token)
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


