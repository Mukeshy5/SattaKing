export const origin = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
export async function api(path, method = 'GET', body, signal) {
  let response
  try {
    response = await fetch(origin + '/api' + path, {
      method, credentials: 'include', signal,
      headers: { 'X-CityPick': '1', ...(body && { 'Content-Type': 'application/json' }) },
      body: body && JSON.stringify(body),
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new Error('Unable to reach CityPick. Check your connection and try again.')
  }
  if (response.status === 204) return null
  const data = await response.json().catch(() => null)
  if (!response.ok || data === null) {
    if (response.status === 401 && !path.startsWith('/auth/')) window.dispatchEvent(new Event('session-expired'))
    throw Object.assign(new Error(data?.message || 'The API is unavailable. Try again shortly.'), { status: response.status })
  }
  return data
}
export function query(path, values) {
  return path + '?' + new URLSearchParams(Object.entries(values).filter(([, v]) => v !== '' && v != null))
}
