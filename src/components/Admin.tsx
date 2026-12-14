import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../network/client'
import { refreshContent } from '../content/catalogue'
import { serialize, parseClubs } from '../content/transfer'
import type { Club, Lang } from '../model'

type Profile = { id: string; username: string; suspended: boolean }
type Stats = { users: number; reviews: number; learners: number }
export default function Admin({ clubs }: { clubs: Club[] }) {
  const lang = useTranslation().i18n.language as Lang
  const ar = lang === 'ar'
  const [records, set] = useState<Club[]>([])
  const [profiles, people] = useState<Profile[]>([])
  const [stats, statsOf] = useState<Stats>()
  const [message, note] = useState('')
  const [text, edit] = useState('')
  const [checked, check] = useState(false)
  const [busy, wait] = useState(false)
  async function run(operation: () => Promise<void>) {
    wait(true)
    note('')
    try {
      await operation()
      note(ar ? 'تمّ الحفظ' : 'Saved')
    } catch {
      note(ar ? 'تعذّر الحفظ. راجع الصلاحيات والبيانات.' : 'Save failed. Check access and values.')
    } finally {
      wait(false)
    }
  }
  async function load() {
    const [users, summary] = await Promise.all([
      api!.from('profiles').select('id,username,suspended').order('username'),
      api!.rpc('admin_stats'),
    ])
    if (users.error || summary.error) throw Error()
    people(users.data)
    statsOf(summary.data)
  }
  useEffect(() => {
    load().catch(() => note(ar ? 'تعذّر التحميل' : 'Load failed'))
  }, [ar])
  function stage(rows: Club[]) {
    set(rows)
    edit(serialize(rows, 'json'))
    check(false)
    note('')
  }
  function download(format: 'csv' | 'json') {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(
      new Blob([serialize(clubs, format)], {
        type: format === 'csv' ? 'text/csv' : 'application/json',
      }),
    )
    link.download = 'football-memory.' + format
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  return (
    <div className="stack">
      {stats && (
        <div className="panel row flex-wrap">
          <span>
            {ar ? 'الحسابات' : 'Accounts'} {stats.users}
          </span>
          <span>
            {ar ? 'المتعلّمون' : 'Learners'} {stats.learners}
          </span>
          <span>
            {ar ? 'المراجعات' : 'Reviews'} {stats.reviews}
          </span>
        </div>
      )}
      <section className="stack panel">
        <h2>{ar ? 'الأندية والشعارات والمصادر' : 'Clubs, crests and sources'}</h2>
        <div className="toolbar">
          <button className="secondary" onClick={() => download('csv')}>
            ↓ CSV
          </button>
          <button className="secondary" onClick={() => download('json')}>
            ↓ JSON
          </button>
          <input
            className="max-w-full"
            type="file"
            accept=".csv,.json"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (!file) return
              try {
                if (file.size > 1000000) throw Error()
                stage(parseClubs(await file.text(), file.name.endsWith('.csv') ? 'csv' : 'json'))
              } catch {
                stage([])
                note(ar ? 'ملف غير صالح' : 'Invalid import')
              }
            }}
          />
        </div>
        <select
          value={records.length === 1 ? records[0].id : ''}
          onChange={(e) => stage(clubs.filter((c) => c.id === e.target.value))}
        >
          <option value="">{ar ? 'اختر ناديًا للتعديل' : 'Choose a club to edit'}</option>
          {clubs.map((c) => (
            <option value={c.id} key={c.id}>
              {c[lang]}
            </option>
          ))}
        </select>
        {!!records.length && (
          <>
            <textarea
              aria-label="JSON"
              dir="ltr"
              className="font-mono text-sm"
              rows={15}
              value={text}
              onChange={(e) => {
                edit(e.target.value)
                check(false)
              }}
            />
            <label>
              <input type="checkbox" checked={checked} onChange={(e) => check(e.target.checked)} />{' '}
              {ar ? 'راجعت الحقائق وحقوق نشر الشعارات' : 'I verified facts and artwork permissions'}
            </label>
            <button
              className="primary"
              disabled={busy || !checked}
              onClick={() =>
                run(async () => {
                  const data = parseClubs(text, 'json')
                  const { error } = await api!
                    .from('clubs')
                    .upsert(
                      data.map((c) => ({
                        id: c.id,
                        data: c,
                        published: true,
                        updated_at: new Date().toISOString(),
                      })),
                    )
                  if (error) throw error
                  await refreshContent()
                  stage([])
                })
              }
            >
              {ar ? 'نشر التغييرات' : 'Publish changes'}
            </button>
          </>
        )}
        <p role="status">{message}</p>
      </section>
      <section className="panel stack">
        <h2>{ar ? 'المستخدمون' : 'Users'}</h2>
        {profiles.map((p) => (
          <div key={p.id} className="row">
            {p.username}
            <button
              disabled={busy}
              className="secondary"
              onClick={() =>
                run(async () => {
                  const { error } = await api!
                    .from('profiles')
                    .update({ suspended: !p.suspended })
                    .eq('id', p.id)
                  if (error) throw error
                  await load()
                })
              }
            >
              {p.suspended
                ? ar
                  ? 'تفعيل المنافسات'
                  : 'Enable competition'
                : ar
                  ? 'إيقاف المنافسات'
                  : 'Suspend competition'}
            </button>
          </div>
        ))}
      </section>
    </div>
  )
}
