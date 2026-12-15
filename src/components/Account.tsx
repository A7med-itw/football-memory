import { AccountProfile } from './Profile'
import { availableProviders, authReturn, type Provider } from '../network/providers'
import { Mail, LogOut, UserRound, ArrowRight } from 'lucide-react'
import { rememberInvitation } from '../network/invites'
import { supported, subscribed, enablePush, disablePush } from '../network/push'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { User } from '@supabase/supabase-js'
import { useLiveQuery } from 'dexie-react-hooks'
import { api, home } from '../network/client'
import { db, migrate } from '../storage/log'

export function Account({
  user,
  friends,
  practice,
}: {
  user: User | null
  friends: () => void
  practice: () => void
}) {
  const { i18n } = useTranslation()
  const ar = i18n.language === 'ar'
  const [providers, enable] = useState<Provider[]>([])
  const [sent, emailSent] = useState(false)
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('')
  const guest = useLiveQuery(() => db.events.where('owner').equals('guest').count())
  const [push, setPush] = useState(false)
  useEffect(() => {
    const ctrl = new AbortController()
    if (!user)
      availableProviders(ctrl.signal)
        .then(enable)
        .catch(() => {})
    if (user && supported())
      subscribed()
        .then(setPush)
        .catch(() => setPush(false))
    return () => ctrl.abort()
  }, [user])
  const [busy, setBusy] = useState(false)
  async function act(task: () => Promise<unknown>, message = '') {
    setBusy(true)
    setStatus('')
    try {
      const result = (await task()) as { error?: Error } | undefined
      if (result?.error) throw result.error
      setStatus(message)
      if (message && !user) emailSent(true)
    } catch (err) {
      if (err && typeof err === 'object' && 'status' in err && err.status === 429) {
        setStatus(
          ar
            ? 'طلبات كثيرة. انتظر قليلًا قبل المحاولة مجددًا.'
            : 'Too many requests. Wait a moment before retrying.',
        )
        return
      }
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
    <section className="panel stack account-card">
      <div className="row">
        <div className="account-icon">
          <UserRound />
        </div>
        <div className="min-w-0">
          <h2 className="break-words">
            {user ? <bdi>{user.email}</bdi> : ar ? 'احتفظ بتقدّمك' : 'Keep your progress'}
          </h2>
          <p className="muted text-sm">
            {user ? (
              <bdi>
                {user.identities
                  ?.map((i) =>
                    i.provider === 'apple'
                      ? 'Apple'
                      : i.provider === 'google'
                        ? 'Google'
                        : ar
                          ? 'البريد الإلكتروني'
                          : 'Email',
                  )
                  .join(' · ')}
              </bdi>
            ) : ar ? (
              'زامن مراجعاتك بين الأجهزة والعب مع أصدقائك.'
            ) : (
              'Sync reviews across devices and play with friends.'
            )}
          </p>
        </div>
      </div>
      {user ? (
        <>
          <AccountProfile owner={user.id} friends={friends} />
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
            <LogOut size={16} />
            {ar ? 'تسجيل الخروج من هذا الجهاز' : 'Sign out on this device'}
          </button>
        </>
      ) : (
        <>
          {authReturn && !sent && (
            <p role="alert">
              {ar
                ? 'لم يكتمل تسجيل الدخول. حاول مجددًا من المتصفح نفسه.'
                : 'Sign-in was not completed. Try again in this browser.'}
            </p>
          )}
          {providers.includes('google') && (
            <p className="muted text-sm">
              {ar
                ? 'نستخدم معرّف Google وبريدك وبيانات ملفك الأساسية لربط تقدّمك بحسابك.'
                : 'We use your Google ID, email and basic profile to connect your progress to your account.'}{' '}
              <a
                href={import.meta.env.BASE_URL + 'privacy.html' + (ar ? '' : '#en')}
                target="_blank"
                rel="noreferrer"
              >
                {ar ? 'سياسة الخصوصية' : 'Privacy Policy'}
              </a>
            </p>
          )}
          {providers.map((provider) => (
            <button
              key={provider}
              className={'provider ' + provider}
              disabled={busy}
              onClick={() =>
                act(() => {
                  rememberInvitation(location.search, Date.now())
                  return api!.auth.signInWithOAuth({
                    provider,
                    options: {
                      redirectTo: home(),
                      ...(provider === 'google'
                        ? { queryParams: { prompt: 'select_account' } }
                        : { scopes: 'email name' }),
                    },
                  })
                })
              }
            >
              {ar ? 'المتابعة عبر' : 'Continue with'} {provider === 'google' ? 'Google' : 'Apple'}
            </button>
          ))}
          {!!providers.length && (
            <div className="divider">{ar ? 'أو بالبريد الإلكتروني' : 'or use email'}</div>
          )}
          {import.meta.env.VITE_PUBLIC_EMAIL_ENABLED !== 'true' && (
            <p className="muted">
              {ar
                ? 'روابط البريد متاحة حاليًا لفريق المشروع فقط. يمكنك مواصلة التدريب كضيف.'
                : 'Email links are currently limited to project team members. You can keep practicing as a guest.'}
            </p>
          )}
          {!sent ? (
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault()
                rememberInvitation(location.search, Date.now())
                void act(
                  () =>
                    api!.auth.signInWithOtp({
                      email: email.trim(),
                      options: { emailRedirectTo: home() },
                    }),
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
                aria-label={ar ? 'البريد الإلكتروني' : 'Email'}
                onChange={(e) => setEmail(e.target.value)}
              />
              <button disabled={busy} className="primary">
                <Mail size={18} />
                {ar ? 'إرسال رابط الدخول' : 'Email a sign-in link'}
              </button>
            </form>
          ) : (
            <div className="stack">
              <bdi>{email}</bdi>
              <button
                className="secondary"
                onClick={() => {
                  emailSent(false)
                  setStatus('')
                }}
              >
                {ar ? 'تغيير البريد أو إعادة المحاولة' : 'Change email or try again'}
              </button>
            </div>
          )}
          <button className="secondary" onClick={practice}>
            {ar ? 'متابعة التدريب كضيف' : 'Continue as guest'}
            <ArrowRight className="flip" size={16} />
          </button>
        </>
      )}
      {status && <p role="status">{status}</p>}
    </section>
  )
}
