export const API_ORIGIN =
  (import.meta.env.VITE_API_BASE_URL ?? 'https://eduminds-app.onrender.com').replace(/\/$/, '')

export const BASE_URL = `${API_ORIGIN}/api/v1`
