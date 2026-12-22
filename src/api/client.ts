/**
 * Thin fetch wrapper for the portal API.
 * In the prototype, MSW answers these requests with sample data (see src/mocks).
 * To use a real backend, set VITE_API_BASE_URL and VITE_USE_MOCKS=false.
 */
const baseUrl = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '')

export class ApiError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function apiGet<T>(path: string): Promise<T> {
  // An absolute URL, so the same call also works in unit tests (Node fetch needs one).
  const url = new URL(`${baseUrl}${path}`, window.location.origin)
  const res = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new ApiError(res.status, `GET ${path} failed with ${res.status}`)
  return (await res.json()) as T
}

/** Sends JSON. For calls that change something and answer with no body. */
export async function apiPost(path: string, body: unknown): Promise<void> {
  const url = new URL(`${baseUrl}${path}`, window.location.origin)
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new ApiError(res.status, `POST ${path} failed with ${res.status}`)
}
