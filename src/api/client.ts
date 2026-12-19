export const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

type CsrfToken = { headerName: string }

async function readError(response: Response) {
  const body = await response.json().catch(() => null) as { message?: string } | null
  return new ApiError(response.status, body?.message || '요청을 처리하지 못했습니다. 다시 시도해 주세요.')
}

async function csrfHeader() {
  const response = await fetch(`${apiBaseUrl}/api/auth/csrf`, { credentials: 'include' })
  if (!response.ok) throw await readError(response)
  const csrf = await response.json() as CsrfToken
  const cookie = document.cookie.split('; ').find(value => value.startsWith('XSRF-TOKEN='))
  if (!cookie) throw new ApiError(403, '보안 토큰을 받을 수 없습니다. 다시 시도해 주세요.')
  return { [csrf.headerName]: decodeURIComponent(cookie.slice('XSRF-TOKEN='.length)) }
}

async function send(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers)
  if (init.body) headers.set('Content-Type', 'application/json')
  if (init.method && init.method !== 'GET') {
    const csrf = await csrfHeader()
    Object.entries(csrf).forEach(([name, value]) => headers.set(name, value))
  }
  return fetch(`${apiBaseUrl}${path}`, { ...init, headers, credentials: 'include' })
}

export async function apiRequest<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  let response = await send(path, init)
  if (response.status === 401 && retry && path !== '/api/auth/reissue' && path !== '/api/members/onboarding') {
    const refreshed = await send('/api/auth/reissue', { method: 'POST' })
    if (refreshed.ok) response = await send(path, init)
  }
  if (!response.ok) throw await readError(response)
  return response.status === 204 || response.headers.get('Content-Length') === '0'
    ? undefined as T
    : response.json() as Promise<T>
}
