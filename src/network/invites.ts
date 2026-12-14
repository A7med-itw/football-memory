// PKCE can return to the site root in a new tab. Retain only an invitation ID.
const key = 'fm.invitation'
export function rememberInvitation(search: string, now: number) {
  const incoming = new URLSearchParams(search)
  for (const kind of ['room', 'friend']) {
    const value = incoming.get(kind)
    if (value && /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(value)) {
      localStorage.setItem(key, JSON.stringify({ kind, value, until: now + 1800000 }))
      return
    }
  }
}
export function getInvitation(search: string, now: number) {
  const params = new URLSearchParams(search)
  if (params.has('room') || params.has('friend') || params.has('inbox')) return params
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (saved && saved.until > now && ['room', 'friend'].includes(saved.kind))
      params.set(saved.kind, saved.value)
  } catch {
    localStorage.removeItem(key)
  }
  return params
}
export const clearInvitation = () => localStorage.removeItem(key)
