import { createClient, type User } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { synchronize } from '../storage/log'
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const api = url && key ? createClient(url, key, { auth: { flowType: 'pkce' } }) : null
export const home = () => location.origin + import.meta.env.BASE_URL
export function useIdentity() {
  const [user, setUser] = useState<User | null | undefined>(api ? undefined : null)
  useEffect(() => {
    if (!api) return
    const { data } = api.auth.onAuthStateChange((_, u) => setUser(u?.user ?? null))
    return () => data.subscription.unsubscribe()
  }, [])
  return user
}
export async function sync(owner: string) {
  const client = api
  if (!client || owner === 'guest') return
  await synchronize(owner, {
    async send(batch) {
      const { error } = await client.rpc('append_reviews', {
        account: owner,
        batch: batch.map(({ owner, pending, at, ...e }) => ({
          ...e,
          at: new Date(at).toISOString(),
        })),
      })
      if (error) throw error
    },
    async pull(seq) {
      const { data, error } = await client
        .from('reviews')
        .select('*')
        .eq('owner', owner)
        .gt('seq', seq)
        .order('seq')
        .limit(200)
      if (error) throw error
      return data.map((e) => ({ ...e, at: Date.parse(e.at) }))
    },
  })
}
export function useSync(owner: string, pending: number) {
  const [state, update] = useState<'offline' | 'syncing' | 'error' | 'ok'>(
    navigator.onLine ? 'ok' : 'offline',
  )
  const [retry, restart] = useState(0)
  useEffect(() => {
    let disposed = false,
      running = false
    const attempt = async () => {
      if (disposed || running) return
      if (!navigator.onLine) {
        update('offline')
        return
      }
      if (owner === 'guest' || !api) {
        update('ok')
        return
      }
      running = true
      update('syncing')
      try {
        await sync(owner)
        if (!disposed) update('ok')
      } catch {
        if (!disposed) update('error')
      } finally {
        running = false
      }
    }
    const timer = setTimeout(attempt, 300)
    const interval = setInterval(() => {
      if (!document.hidden) void attempt()
    }, 60000)
    window.addEventListener('online', attempt)
    window.addEventListener('offline', attempt)
    window.addEventListener('focus', attempt)
    return () => {
      disposed = true
      clearInterval(interval)
      clearTimeout(timer)
      window.removeEventListener('online', attempt)
      window.removeEventListener('offline', attempt)
      window.removeEventListener('focus', attempt)
    }
  }, [owner, pending, retry])
  return { state, retry: () => restart((n) => n + 1) }
}
