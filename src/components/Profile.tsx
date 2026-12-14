import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AtSign, Check, Pencil, UserPlus, Users } from 'lucide-react'
import { api } from '../network/client'

export type Profile = { username: string; suspended: boolean; code: string }
export function Username({
  current = '',
  saved,
}: {
  current?: string
  saved: (name: string) => void
}) {
  const ar = useTranslation().i18n.language === 'ar'
  const [editing, edit] = useState(!current)
  const [draft, set] = useState(current)
  const [status, show] = useState<'taken' | 'error' | 'busy' | 'saved'>()
  const valid = /^[a-z0-9_]{3,24}$/.test(draft)
  const busy = status === 'busy'
  return editing ? (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault()
        if (busy || !valid) return
        show('busy')
        const { data, error } = await api!.rpc('set_username', { handle: draft })
        if (error) show(error.code === '23505' ? 'taken' : 'error')
        else {
          saved(data)
          edit(false)
          show('saved')
        }
      }}
    >
      <label className="stack">
        <strong>{ar ? 'اسم المستخدم العام' : 'Public username'}</strong>
        <span className="field-icon" dir="ltr">
          <AtSign size={18} />
          <input
            required
            autoCapitalize="none"
            spellCheck={false}
            autoComplete="username"
            maxLength={24}
            disabled={busy}
            placeholder="football_fan"
            value={draft}
            onChange={(e) => {
              set(e.target.value.trim().replace(/^@/, '').toLowerCase())
              show(undefined)
            }}
          />
        </span>
      </label>
      <p className="muted text-sm">
        {ar
          ? 'يبحث عنك أصدقاؤك بهذا الاسم. استخدم 3 إلى 24 حرفًا إنجليزيًا أو رقمًا أو شرطة سفلية.'
          : 'Friends can find you by this name. Use 3–24 letters (a–z), digits or underscores.'}
      </p>
      {status === 'taken' && (
        <p role="alert">
          {ar
            ? 'هذا الاسم مستخدم. جرّب إضافة رقم أو تغيير الاسم.'
            : 'That name is taken. Try adding a number.'}
        </p>
      )}
      {status === 'error' && (
        <p role="alert">
          {ar ? 'تعذّر حفظ الاسم. حاول مجددًا.' : 'Could not save your name. Try again.'}
        </p>
      )}
      <div className="row">
        <button className="primary grow" disabled={!valid || busy}>
          {ar ? 'حفظ الاسم' : 'Save username'}
        </button>
        {current && (
          <button
            className="secondary"
            type="button"
            disabled={busy}
            onClick={() => {
              set(current)
              edit(false)
              show(undefined)
            }}
          >
            {ar ? 'إلغاء' : 'Cancel'}
          </button>
        )}
      </div>
    </form>
  ) : (
    <div className="row flex-wrap">
      <bdi dir="ltr" className="break-all">
        @{current}
      </bdi>
      {status === 'saved' && <Check color="var(--green)" size={18} />}
      <button className="secondary" onClick={() => edit(true)}>
        <Pencil size={16} />
        {ar ? 'تعديل الاسم' : 'Edit username'}
      </button>
    </div>
  )
}

export function AccountProfile({ owner, friends }: { owner: string; friends: () => void }) {
  const { t, i18n } = useTranslation()
  const ar = i18n.language === 'ar'
  const [profile, set] = useState<Pick<Profile, 'username' | 'suspended'> | null>()
  const [failed, fail] = useState(false)
  const [attempt, retry] = useState(0)
  useEffect(() => {
    let active = true
    api!
      .from('profiles')
      .select('username,suspended')
      .eq('id', owner)
      .maybeSingle()
      .then(({ data, error }) => {
        if (active) {
          fail(!!error)
          if (!error) set(data)
        }
      })
    return () => {
      active = false
    }
  }, [owner, attempt])
  if (failed)
    return (
      <button className="secondary" onClick={() => retry((x) => x + 1)}>
        {t('retry')}
      </button>
    )
  if (profile === undefined) return <p>{t('loading')}</p>
  if (profile?.suspended)
    return <p>{ar ? 'المنافسات موقوفة لهذا الحساب' : 'Competition access suspended'}</p>
  return (
    <>
      <Username
        current={profile?.username}
        saved={(username) => set({ username, suspended: false })}
      />
      {profile && (
        <button className="primary" onClick={friends}>
          <Users size={18} />
          {ar ? 'إدارة الأصدقاء والبحث' : 'Find and manage friends'}
        </button>
      )}
    </>
  )
}

export function Suggestions({
  query,
  exclude,
  add,
  busy,
}: {
  query: string
  exclude: string[]
  add: (name: string) => void
  busy: boolean
}) {
  const ar = useTranslation().i18n.language === 'ar'
  const prefix = query.trim().toLowerCase().replace(/^@/, '')
  const [result, show] = useState<{ term: string; names: string[]; failed: boolean }>()
  useEffect(() => {
    if (!/^[a-z0-9_]{2,24}$/.test(prefix)) return
    const ctrl = new AbortController()
    const timer = setTimeout(async () => {
      const { data, error } = await api!.rpc('search_profiles', { prefix }).abortSignal(ctrl.signal)
      if (!ctrl.signal.aborted)
        show({
          term: prefix,
          names: (data ?? []).map((p: { username: string }) => p.username),
          failed: !!error,
        })
    }, 320)
    return () => {
      clearTimeout(timer)
      ctrl.abort()
    }
  }, [prefix])
  if (!result || result.term !== prefix) return null
  if (result.failed) return <p role="alert">{ar ? 'تعذّر البحث الآن' : 'Search unavailable'}</p>
  if (!result.names.length)
    return (
      <p className="muted" role="status">
        {ar ? 'لا توجد أسماء مطابقة' : 'No matching usernames'}
      </p>
    )
  return (
    <ul className="stack">
      {result.names
        .filter((n) => !exclude.includes(n))
        .map((n) => (
          <li className="row" key={n}>
            <bdi dir="ltr">@{n}</bdi>
            <button disabled={busy} className="secondary" onClick={() => add(n)}>
              <UserPlus size={16} />
              {ar ? 'إضافة' : 'Add'}
            </button>
          </li>
        ))}
    </ul>
  )
}
