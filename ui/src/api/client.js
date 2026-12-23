/**
 * Grove API v1 client boundary.
 *
 * When the backend is ready, set:
 *   VITE_API_BASE_URL=https://your-api.example.com/api/v1
 *   VITE_API_MODE=live
 *
 * While the backend is in development, API_MODE defaults to "local", which
 * mirrors the exact response envelopes, pagination, role checks (401/403),
 * free-plan AI quota checks (402), and error shape `{ error: { code, message } }`.
 */

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '')
export const API_MODE = import.meta.env.VITE_API_MODE || 'local'

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.body = { error: { code, message } }
  }
}

export function paginate(items, { page = 1, limit = 20 } = {}) {
  const safeLimit = Math.max(1, Math.min(100, Number(limit) || 20))
  const total = items.length
  const totalPages = Math.max(1, Math.ceil(total / safeLimit))
  const safePage = Math.max(1, Math.min(totalPages, Number(page) || 1))
  const start = (safePage - 1) * safeLimit
  return {
    items: items.slice(start, start + safeLimit),
    pagination: { page: safePage, limit: safeLimit, total, totalPages, hasMore: safePage < totalPages },
  }
}

export function buildQuery(params = {}) {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== 'all') {
      search.set(key, String(value))
    }
  })
  const query = search.toString()
  return query ? `?${query}` : ''
}

export async function apiRequest(path, { method = 'GET', body, signal } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    credentials: 'include', // sends httpOnly session cookie
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  })

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    const err = payload?.error || {}
    throw new ApiError(
      response.status,
      err.code || `HTTP_${response.status}`,
      err.message || response.statusText || 'Request failed.',
    )
  }
  return payload
}
