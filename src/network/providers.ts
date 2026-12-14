export const providers = ['google', 'apple'] as const
export type Provider = (typeof providers)[number]
export async function availableProviders(signal: AbortSignal) {
  const url = import.meta.env.VITE_SUPABASE_URL
  const response = await fetch(new URL('/auth/v1/settings', url), {
    headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
    signal,
    cache: 'no-store',
  })
  if (!response.ok) throw Error('Authentication settings unavailable')
  const { external } = await response.json()
  return providers.filter((provider) => external?.[provider] === true)
}
// Capture the return state before the PKCE client removes the query string.
const params =
  typeof location === 'undefined' ? new URLSearchParams() : new URLSearchParams(location.search)
export const authReturn =
  params.has('code') ||
  params.has('error') ||
  (typeof location !== 'undefined' && new URLSearchParams(location.hash.slice(1)).has('error'))
