import { rememberInvitation } from '../network/invites'
import { supported, subscribed, enablePush, disablePush } from '../network/push'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { User } from '@supabase/supabase-js'
import { useLiveQuery } from 'dexie-react-hooks'
import { api, home } from '../network/client'
import { db, migrate } from '../storage/log'

export function Account({ user }: { user: User | null }) {
  const { i18n } = useTranslation()
  const ar = i18n.language === 'ar'
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('')
  const guest = useLiveQuery(() => db.events.where('owner').equals('guest').count())
  const [push, setPush] = useState(false)
  useEffect(() => {
    if (user && supported())
      subscribed()
        .then(setPush)
        .catch(() => setPush(false))
  }, [user])
  const [busy, setBusy] = useState(false)
  async function act(task: () => Promise<unknown>, message = '') {
    setBusy(true)
    try {
      const result = (await task()) as { error?: Error } | undefined
      if (result?.error) throw result.error
      setStatus(message)
    } catch {
      setStatus(
        ar
          ? 'تعذّرت العملية. تحقّق من الاتصال وأعد المحاولة.'
          : 'Request failed. Check your connection and try again.',
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="panel stack">
      <h2>{user ? user.email : ar ? 'تسجيل الدخول' : 'Sign in'}</h2>
      {user ? (
        <>
          {!!guest && (
            <button
              className="primary"
              disabled={busy}
              onClick={() =>
                act(() => migrate(user.id), ar ? 'نُقل التقدّم' : 'Progress transferred')
              }
            >
              {ar ? 'نقل مراجعات الضيف لهذا الحساب' : 'Move guest reviews to this account'} ({guest}
              )
            </button>
          )}
          {supported() && (
            <button
              disabled={busy}
              className="secondary"
              onClick={() =>
                act(async () => {
                  if (push) await disablePush()
                  else await enablePush()
                  setPush(!push)
                })
              }
            >
              {push
                ? ar
                  ? 'إيقاف إشعارات الجهاز'
                  : 'Disable push'
                : ar
                  ? 'تفعيل إشعارات الجهاز'
                  : 'Enable push'}
            </button>
          )}
          <button
            className="secondary"
            onClick={() =>
              act(async () => {
                if (push) await disablePush().catch(() => {})
                return api!.auth.signOut({ scope: 'local' })
              })
            }
          >
            {ar ? 'تسجيل الخروج' : 'Sign out'}
          </button>
        </>
      ) : (
        <>
          {import.meta.env.VITE_GOOGLE_AUTH_ENABLED === 'true' && (
            <button
              className="secondary"
              disabled={busy}
              onClick={() =>
                act(() => {
                  rememberInvitation(location.search, Date.now())
                  return api!.auth.signInWithOAuth({
                    provider: 'google',
                    options: { redirectTo: home() },
                  })
                })
              }
            >
              {ar ? 'المتابعة عبر Google' : 'Continue with Google'}
            </button>
          )}
          {import.meta.env.VITE_PUBLIC_EMAIL_ENABLED !== 'true' && (
            <p className="muted">
              {ar
                ? 'روابط البريد متاحة حاليًا لفريق المشروع فقط. يمكنك مواصلة التدريب كضيف.'
                : 'Email links are currently limited to project team members. You can keep practicing as a guest.'}
            </p>
          )}
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              rememberInvitation(location.search, Date.now())
              void act(
                () => api!.auth.signInWithOtp({ email, options: { emailRedirectTo: home() } }),
                ar ? 'افتح رابط الدخول في هذا المتصفح' : 'Open the sign-in link in this browser',
              )
            }}
          >
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              dir="ltr"
              placeholder="Email"
              aria-label="Email"
              onChange={(e) => setEmail(e.target.value)}
            />
            <button disabled={busy} className="primary">
              {ar ? 'إرسال رابط الدخول' : 'Email a sign-in link'}
            </button>
          </form>
        </>
      )}
      {status && <p role="status">{status}</p>}
    </section>
  )
}
