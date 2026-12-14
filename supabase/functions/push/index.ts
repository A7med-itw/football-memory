import { createClient } from 'npm:@supabase/supabase-js@2.120.0'
import webpush from 'npm:web-push@3.6.7'
import { timingSafeEqual } from 'node:crypto'
const env = (name: string) => Deno.env.get(name) ?? ''
const secret = env('PUSH_WEBHOOK_SECRET')
const encode = (s: string) => new TextEncoder().encode(s)
const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'))
webpush.setVapidDetails(env('VAPID_SUBJECT'), env('VAPID_PUBLIC_KEY'), env('VAPID_PRIVATE_KEY'))
const supported = new Set([
  'fcm.googleapis.com',
  'updates.push.services.mozilla.com',
  'web.push.apple.com',
])
Deno.serve(async (req) => {
  const token = req.headers.get('x-push-secret') ?? ''
  if (
    req.method !== 'POST' ||
    secret.length < 32 ||
    encode(token).length !== encode(secret).length ||
    !timingSafeEqual(encode(token), encode(secret))
  )
    return new Response(null, { status: 403 })
  const payload = await req.json()
  if (payload.type !== 'INSERT' || payload.schema !== 'public' || payload.table !== 'notifications')
    return new Response(null, { status: 400 })
  const { data: notice } = await db
    .from('notifications')
    .select('recipient,seen')
    .eq('id', payload.record?.id)
    .maybeSingle()
  if (!notice || notice.seen) return new Response(null, { status: 204 })
  const { data, error } = await db
    .from('subscriptions')
    .select('endpoint,keys')
    .eq('owner', notice.recipient)
    .limit(10)
  if (error) return new Response(null, { status: 503 })
  let failures = 0
  await Promise.all(
    data.map(async (sub) => {
      try {
        const url = new URL(sub.endpoint)
        if (
          url.protocol !== 'https:' ||
          url.port ||
          url.username ||
          url.password ||
          !supported.has(url.hostname)
        )
          return
        await webpush.sendNotification(
          sub,
          JSON.stringify({ ar: 'لديك إشعار جديد في المنافسات', en: 'New activity in your arena' }),
          { TTL: 3600, timeout: 6000 },
        )
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode
        if (status === 404 || status === 410)
          await db.from('subscriptions').delete().eq('endpoint', sub.endpoint)
        else failures++
      }
    }),
  )
  return new Response(null, { status: failures ? 503 : 204 })
})
