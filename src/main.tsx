import { authReturn } from './network/providers'
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  Swords,
  ChartNoAxesColumn,
  Globe2,
  GraduationCap,
  Shirt,
  UserRound,
  Zap,
  WifiOff,
} from 'lucide-react'
import './i18n'
import './style.css'
import { Training } from './components/Training'
import { Library, Stats } from './components/Library'
import { Account } from './components/Account'
import { mergeContent, refreshContent } from './content/catalogue'
import { replay, report } from './learning/engine'
import { api, useIdentity, useSync } from './network/client'
import { db, historyFor } from './storage/log'
import type { User } from '@supabase/supabase-js'

import { getInvitation } from './network/invites'
const Admin = lazy(() => import('./components/Admin'))
const Arena = lazy(() => import('./components/Arena'))
function App() {
  const user = useIdentity()
  const { t, i18n } = useTranslation()
  useEffect(() => {
    document.documentElement.lang = i18n.language
    document.documentElement.dir = i18n.dir()
    localStorage.setItem('fm-lang', i18n.language)
  }, [i18n.language])
  useEffect(() => {
    refreshContent().catch(() => {})
  }, [])
  return user === undefined ? (
    <p>{t('loading')}</p>
  ) : (
    <Workspace key={user?.id ?? 'guest'} user={user} />
  )
}
function Workspace({ user }: { user: User | null }) {
  const { t, i18n } = useTranslation()
  const ar = i18n.language === 'ar'
  const owner = user?.id ?? 'guest'
  const [page, go] = useState(() => {
    const link = getInvitation(location.search, Date.now())
    return api && ['friend', 'room', 'inbox'].some((k) => link.has(k))
      ? 'arena'
      : api && authReturn
        ? 'account'
        : 'practice'
  })
  const events = useLiveQuery(() => historyFor(owner), [owner])
  const overrides = useLiveQuery(() => db.content.toArray())
  const clubs = useMemo(() => mergeContent(overrides ?? []), [overrides])
  const cards = useMemo(() => replay(events ?? []), [events])
  const { state, retry } = useSync(owner, events?.filter((e) => e.pending).length ?? 0)
  const [now, tick] = useState(Date.now)
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), 10000)
    return () => clearInterval(id)
  }, [])
  if (!events || !overrides) return <div className="centered">{t('loading')}</div>
  const context = { events, cards, clubs, now }
  const stats = report(events, now)
  const tabs = [
    ['practice', GraduationCap],
    ['clubs', Shirt],
    ['stats', ChartNoAxesColumn],
    ...(api ? ([['arena', Swords]] as const) : []),
  ] as const
  return (
    <>
      <header>
        <div className="wrap header">
          <button className="brand" onClick={() => go('practice')}>
            <img width="46" alt="" src={import.meta.env.BASE_URL + 'mark.svg'} />
            <span dir="ltr">
              Football <em>Memory</em>
            </span>
          </button>
          <nav>
            {tabs.map(([id, Icon]) => (
              <button
                key={id}
                aria-current={page === id ? 'page' : undefined}
                onClick={() => go(id)}
              >
                <Icon size={21} />
                {t(id)}
              </button>
            ))}
          </nav>
          <div className="tools">
            <button onClick={() => void i18n.changeLanguage(ar ? 'en' : 'ar')}>
              <Globe2 size={18} />
              {ar ? 'EN' : 'العربية'}
            </button>
            {api ? (
              <button className="secondary" onClick={() => go('account')}>
                <UserRound size={18} />
                {user ? t('account') : ar ? 'دخول' : 'Sign in'}
              </button>
            ) : (
              <span>
                <UserRound size={18} />
                {t('guest')}
              </span>
            )}
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="row title">
          <h1>
            {t(page === 'practice' ? 'progress' : page === 'account' && !user ? 'signIn' : page)}
          </h1>
          <div className="summary">
            {state === 'offline' && (
              <span>
                <WifiOff size={16} />
                {t('offline')}
              </span>
            )}
            {state === 'error' && <button onClick={retry}>{t('retry')}</button>}
            <span className="level">
              {t('level')} {stats.level}
            </span>
            <bdi>
              <Zap size={19} fill="currentColor" />
              {stats.points} XP
            </bdi>
          </div>
        </div>
        <div hidden={page !== 'practice'}>
          {page === 'practice' && <Training {...context} owner={owner} />}
        </div>
        {page === 'clubs' && <Library {...context} />}
        {page === 'stats' && <Stats {...context} />}
        {user?.app_metadata.role === 'admin' && page === 'account' && (
          <button className="secondary mb-4" onClick={() => go('admin')}>
            {t('admin')}
          </button>
        )}
        {page === 'admin' && user?.app_metadata.role === 'admin' && (
          <Suspense fallback={t('loading')}>
            <Admin clubs={clubs} />
          </Suspense>
        )}
        {(page === 'arena' || page === 'friends') && user && (
          <Suspense fallback={t('loading')}>
            <Arena owner={owner} clubs={clubs} focusFriends={page === 'friends'} />
          </Suspense>
        )}
        {(page === 'account' || (page === 'arena' && !user)) && api && (
          <Account user={user} practice={() => go('practice')} friends={() => go('friends')} />
        )}
      </main>
      <footer className="wrap text-center text-sm py-6">
        <a
          href={import.meta.env.BASE_URL + 'privacy.html' + (ar ? '' : '#en')}
          target="_blank"
          rel="noreferrer"
        >
          {ar ? 'سياسة الخصوصية' : 'Privacy Policy'}
        </a>
        <p className="muted mt-2">
          {ar ? 'مصدر الشعارات' : 'Crest sources'} ·{' '}
          <a href="https://football-logos.cc/ar/" target="_blank" rel="noreferrer" dir="ltr">
            football-logos.cc
          </a>{' '}
          ·{' '}
          <a href="https://commons.wikimedia.org/" target="_blank" rel="noreferrer" dir="ltr">
            Wikimedia Commons
          </a>
        </p>
        <small className="muted">
          {ar
            ? 'مشروع تعليمي غير تجاري. الشعارات ملك لأصحابها ولا تمثّل اللعبة أي نادٍ.'
            : 'A non-commercial learning project. Marks belong to their owners. No club affiliation.'}
        </small>
      </footer>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
