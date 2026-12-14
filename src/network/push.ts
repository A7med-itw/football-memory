import { api } from './client'
const publicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY
export function supported() {
  return !!(
    publicKey &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window &&
    window.isSecureContext &&
    import.meta.env.PROD
  )
}
async function current() {
  const registration = await navigator.serviceWorker.getRegistration()
  if (!registration) throw Error('Service worker unavailable')
  return registration.pushManager
}
export async function subscribed() {
  if (!supported()) return false
  const subscription = await (await current()).getSubscription()
  if (!subscription) return false
  const { data, error } = await api!
    .from('subscriptions')
    .select('endpoint')
    .eq('endpoint', subscription.endpoint)
    .maybeSingle()
  if (error) throw error
  return !!data
}
export async function disablePush() {
  if (!supported()) return
  const subscription = await (await current()).getSubscription()
  if (!subscription) return
  await subscription.unsubscribe()
  const { error } = await api!.from('subscriptions').delete().eq('endpoint', subscription.endpoint)
  if (error) throw error
}
export async function enablePush() {
  if (!supported() || (await Notification.requestPermission()) !== 'granted')
    throw Error('Permission denied')
  const manager = await current()
  const existing = await manager.getSubscription()
  if (existing) await disablePush()
  const sub = await manager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey })
  const { error } = await api!
    .from('subscriptions')
    .insert({ endpoint: sub.endpoint, keys: sub.toJSON().keys })
  if (error) {
    await sub.unsubscribe()
    throw error
  }
}
