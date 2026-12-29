const configuredApiUrl = (import.meta.env.VITE_API_URL || '').trim()
const API_BASE = (
  configuredApiUrl ||
  (import.meta.env.PROD ? 'https://duo-craft-studio.onrender.com' : '')
).replace(/\/+$/, '')
const TOKEN_KEY = 'duostudio-token'

let unauthorizedHandler = null

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

export function getStoredToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setStoredToken(token) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token)
    else window.localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export class ApiError extends Error {
  constructor(message, status = 0, payload = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.payload = payload
  }
}

export async function apiRequest(path, options = {}) {
  const { timeoutMs = 20000, skipAuth = false, headers = {}, ...rest } = options
  const token = skipAuth ? null : getStoredToken()
  const requestHeaders = { ...headers }

  if (rest.body && !requestHeaders['Content-Type'] && !(rest.body instanceof FormData)) {
    requestHeaders['Content-Type'] = 'application/json'
  }
  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`
  }

  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)

  let response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...rest,
      headers: requestHeaders,
      signal: rest.signal || controller.signal,
    })
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new ApiError('The request timed out. Please check your connection and try again.', 408)
    }
    throw new ApiError('Could not reach the Duo Studio API. Make sure the backend server is running.', 0)
  } finally {
    window.clearTimeout(timer)
  }

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    if (response.status === 401 && token && typeof unauthorizedHandler === 'function') {
      unauthorizedHandler()
    }
    throw new ApiError(
      data?.message || 'We could not complete your request right now. Please try again.',
      response.status,
      data,
    )
  }

  return data ?? {}
}
