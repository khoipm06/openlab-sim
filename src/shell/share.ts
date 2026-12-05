/** State encoding for shareable experiment links. */
const HANDLE = 'exp'

/** Base64url encode/decode of simulation state for shareable links. */
export function encodeState(state: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(state))
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decodeState<T>(encoded: string): T | null {
  try {
    const binary = atob(encoded.replace(/-/g, '+').replace(/_/g, '/'))
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
    return JSON.parse(new TextDecoder().decode(bytes)) as T
  } catch {
    return null
  }
}

export function shareSceneUrl(experimentId: string, state: Record<string, unknown>): string {
  const url = new URL(window.location.href)
  url.searchParams.set(HANDLE, experimentId)
  url.hash = `state=${encodeState({ ...state, exp: experimentId })}`
  return url.toString()
}

export function parseLocation(): { exp?: string; simId?: string; state?: Record<string, unknown> } {
  const params = new URLSearchParams(window.location.search)
  const exp = params.get(HANDLE) ?? undefined
  const simId = params.get('sim') ?? undefined
  const hash = window.location.hash.replace(/^#/, '')
  const match = /(?:^|&)state=([^&]+)/.exec(hash)
  const state = match ? (decodeState<Record<string, unknown>>(match[1]) ?? undefined) : undefined
  return { exp, simId, state }
}