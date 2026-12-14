import { Username, Suggestions, type Profile } from './Profile'
import { getInvitation, clearInvitation } from '../network/invites'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Copy, RefreshCw } from 'lucide-react'
import { api, home } from '../network/client'
import type { Club, Lang } from '../model'

type Player = { username: string; points: number; answered: number }
type Contact = { username: string; accepted: boolean; incoming: boolean }

type Notice = { id: number; kind: string; body: string; seen: boolean }
type Room = { id: string; host: string; kind: string; started: string | null; expires: string }
type State = {
  room: Room
  players: Player[]
  total: number
  n: number
  server_time: string
  prompt: null | { ar: string; en: string; options: string[] }
}
const db = api!

const games = {
  duel: ['مبارزة مباشرة', 'Live Duel'],
  async: ['تحدٍّ خلال ٤٨ ساعة', 'Async Challenge · 48h'],
  league: ['معركة الدوري', 'League Battle'],
  private: ['غرفة خاصة', 'Private Room'],
  speed: ['تحدّي السرعة', 'Speed Challenge'],
}
type Game = keyof typeof games
function unwrap<T>(result: { data: T | null; error: unknown }) {
  if (result.error) throw result.error
  return result.data as T
}
async function rpc<T>(name: string, args = {}): Promise<T> {
  return unwrap(await db.rpc(name, args))
}
function Share({ kind, id }: { kind: string; id: string }) {
  const [copied, set] = useState(false)
  const ar = useTranslation().i18n.language === 'ar'
  const url = home() + '?' + kind + '=' + encodeURIComponent(id)
  return (
    <div className="row flex-wrap">
      <code dir="ltr" className="break-all text-sm">
        {id}
      </code>
      <button
        className="secondary"
        onClick={() =>
          navigator.clipboard
            .writeText(url)
            .then(() => set(true))
            .catch(() => window.prompt('URL', url))
        }
      >
        <Copy size={15} />
        {copied ? '✓' : ar ? 'نسخ رابط الدعوة' : 'Copy invite link'}
      </button>
    </div>
  )
}
function Scores({ players }: { players: Player[] }) {
  return (
    <ol>
      {players.map((p, i) => (
        <li className="row py-2" key={p.username}>
          <bdi>
            {i + 1}. {p.username}
          </bdi>
          <b>{p.points}</b>
        </li>
      ))}
    </ol>
  )
}
function Match({ id, owner, exit }: { id: string; owner: string; exit: () => void }) {
  const { i18n, t } = useTranslation()
  const ar = i18n.language === 'ar'
  const [state, set] = useState<State>()
  const [busy, wait] = useState(false)
  const [error, fail] = useState(false)
  const [clock, tick] = useState(Date.now)
  const [skew, adjust] = useState(0)
  const [feedback, note] = useState<number>()
  async function refresh() {
    try {
      const r = await rpc<State>('room_state', { rid: id })
      set((prev) => (prev && prev.server_time > r.server_time ? prev : r))
      adjust(Date.parse(r.server_time) - Date.now())
      fail(false)
    } catch {
      fail(true)
    }
  }
  useEffect(() => {
    void refresh()
    const channel = db
      .channel('room-' + id)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'players', filter: 'room=eq.' + id },
        refresh,
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'rooms', filter: 'id=eq.' + id },
        refresh,
      )
      .subscribe()
    const timer = setInterval(() => tick(Date.now()), 500)
    const reload = setInterval(() => {
      if (!document.hidden) void refresh()
    }, 15000)
    return () => {
      clearInterval(timer)
      clearInterval(reload)
      void db.removeChannel(channel)
    }
  }, [id])
  async function play(choice?: string) {
    if (busy || !state) return
    wait(true)
    try {
      if (choice) note(await rpc<number>('answer_round', { rid: id, ordinal: state.n, choice }))
      else await rpc('start_room', { rid: id })
      await refresh()
    } catch {
      await refresh()
      fail(true)
    } finally {
      wait(false)
    }
  }
  const left = state
    ? Math.max(0, Math.ceil((Date.parse(state.room.expires) - clock - skew) / 1000))
    : 0
  return (
    <section className="panel stack">
      <div className="row">
        <button className="secondary" onClick={exit}>
          {t('stop')}
        </button>
        <button className="secondary" onClick={refresh}>
          <RefreshCw size={18} />
          {t('retry')}
        </button>
      </div>
      {error && (
        <p role="alert">
          {ar ? 'تعذّر تحديث الغرفة أو انتهت الجولة' : 'Room unavailable or round closed'}
        </p>
      )}
      {state && (
        <>
          <div className="row">
            <h2>{games[state.room.kind as Game][ar ? 0 : 1]}</h2>
            <bdi>{left > 3600 ? Math.ceil(left / 3600) + ' h' : left + ' s'}</bdi>
          </div>
          {!left ? (
            <h3>{t('finish')}</h3>
          ) : !state.room.started ? (
            <>
              <p>{ar ? 'بانتظار انضمام اللاعبين' : 'Waiting for players'}</p>
              <Share id={id} kind="room" />
              {state.room.host === owner && state.room.kind === 'private' && (
                <button
                  className="primary"
                  disabled={busy || state.players.length < 2}
                  onClick={() => play()}
                >
                  {t('start')}
                </button>
              )}
            </>
          ) : state.prompt ? (
            <div>
              <h3>
                {state.n} / {state.total} · {t('founded')}
              </h3>
              <h2>{state.prompt[i18n.language as Lang]}</h2>
              <div className="answers">
                {state.prompt.options.map((v) => (
                  <button
                    className="answer"
                    key={state.n + '-' + v}
                    disabled={busy}
                    onClick={() => play(v)}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <h3>{t('finish')}</h3>
          )}
          {feedback !== undefined && (
            <p role="status" dir="ltr">
              +{feedback}
            </p>
          )}
          <Scores players={state.players} />
        </>
      )}
    </section>
  )
}
export default function Arena({
  owner,
  clubs,
  focusFriends,
}: {
  owner: string
  clubs: Club[]
  focusFriends: boolean
}) {
  const { t, i18n } = useTranslation()
  const ar = i18n.language === 'ar'
  const [profile, identify] = useState<Profile | null>()

  const [params] = useState(() => getInvitation(location.search, Date.now()))
  useEffect(() => {
    clearInvitation()
  }, [])
  const [handle, invite] = useState(params.get('friend') ?? '')
  const [code, enter] = useState(params.get('room') ?? '')
  const [friends, contacts] = useState<Contact[]>([])
  const [rival, challenge] = useState('')
  const [room, join] = useState('')
  const [game, select] = useState<Game>('duel')
  const leagues = [...new Set(clubs.map((c) => c.league).filter((v): v is string => !!v))].filter(
    (v) => clubs.filter((c) => c.league === v && c.founded !== null).length >= 2,
  )
  const [league, filter] = useState(leagues[0])
  const [scores, rank] = useState<Player[]>([])
  const [friendsOnly, scope] = useState(false)
  const [error, fail] = useState(false)
  const [busy, wait] = useState(false)
  const [notices, inbox] = useState<Notice[]>([])
  const [rooms, list] = useState<Room[]>([])
  async function load() {
    const p = unwrap(await db.from('profiles').select('*').eq('id', owner).maybeSingle())
    identify(p)
    if (!p) return
    contacts(await rpc('contacts'))
    rank(await rpc('rankings', { friends_only: friendsOnly }))
    inbox(
      unwrap(
        await db
          .from('notifications')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(25),
      ),
    )
    list(
      unwrap(
        await db
          .from('rooms')
          .select('*')
          .gt('expires', new Date().toISOString())
          .order('created_at', { ascending: false })
          .limit(10),
      ),
    )
  }
  async function run(fn: () => Promise<unknown>) {
    wait(true)
    fail(false)
    try {
      await fn()
      await load()
    } catch {
      fail(true)
    } finally {
      wait(false)
    }
  }
  useEffect(() => {
    void run(async () => {})
    const channel = db
      .channel('inbox-' + owner)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: 'recipient=eq.' + owner,
        },
        () => load().catch(() => fail(true)),
      )
      .subscribe()
    return () => {
      void db.removeChannel(channel)
    }
  }, [owner, friendsOnly, room])
  const connect = (key: string) =>
    run(() => rpc('connect_friend', { handle: key.trim().replace(/^@/, '') }))
  const open = (id: string) =>
    run(async () => {
      await rpc('join_room', { rid: id })
      join(id)
    })
  if (room) return <Match id={room} owner={owner} exit={() => join('')} />
  return (
    <div className="stack">
      {error && (
        <p role="alert">
          {ar
            ? 'تعذّرت العملية. راجع الاسم أو الرمز والاتصال.'
            : 'Check your username, invitation or connection.'}{' '}
          <button onClick={() => run(async () => {})}>{t('retry')}</button>
        </p>
      )}
      {profile === undefined ? null : profile === null ? (
        <section className="panel stack">
          <Username saved={() => void run(async () => {})} />
        </section>
      ) : profile.suspended ? (
        <p>{ar ? 'المنافسات موقوفة لهذا الحساب' : 'Competition access suspended'}</p>
      ) : (
        <>
          {!focusFriends && (
            <section className="panel stack">
              <div className="toolbar">
                {(Object.keys(games) as Game[]).map((key) => (
                  <button
                    key={key}
                    className={key === game ? 'primary' : 'secondary'}
                    onClick={() => select(key)}
                  >
                    {games[key][ar ? 0 : 1]}
                  </button>
                ))}
              </div>
              {game === 'league' && (
                <select value={league} onChange={(e) => filter(e.target.value)}>
                  {leagues.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              )}
              {game === 'async' && (
                <select value={rival} onChange={(e) => challenge(e.target.value)}>
                  <option value="">{ar ? 'اختر صديقًا' : 'Choose a friend'}</option>
                  {friends
                    .filter((f) => f.accepted)
                    .map((f) => (
                      <option key={f.username}>{f.username}</option>
                    ))}
                </select>
              )}
              <button
                className="primary"
                disabled={busy || (game === 'async' && !rival)}
                onClick={() =>
                  run(async () =>
                    join(
                      await rpc('create_room', {
                        game,
                        competition: game === 'league' ? league : null,
                        rival: game === 'async' ? rival : null,
                      }),
                    ),
                  )
                }
              >
                {t('start')}
              </button>
              <form
                className="write-line"
                onSubmit={(e) => {
                  e.preventDefault()
                  void open(code.trim())
                }}
              >
                <input
                  required
                  placeholder={ar ? 'رمز الغرفة' : 'Room code'}
                  value={code}
                  onChange={(e) => enter(e.target.value)}
                />
                <button className="secondary" disabled={busy}>
                  {ar ? 'انضمام' : 'Join'}
                </button>
              </form>
              {rooms.map((r) => (
                <button key={r.id} className="secondary" onClick={() => join(r.id)}>
                  {games[r.kind as Game][ar ? 0 : 1]} · {r.id.slice(0, 8)}
                </button>
              ))}
            </section>
          )}
          <div className="library">
            <section className="panel stack">
              <h3>
                {ar ? 'الأصدقاء' : 'Friends'} · {profile.username}
              </h3>
              <Share id={profile.code} kind="friend" />
              <form
                className="write-line"
                onSubmit={(e) => {
                  e.preventDefault()
                  void connect(handle)
                }}
              >
                <input
                  required
                  dir="ltr"
                  autoCapitalize="none"
                  spellCheck={false}
                  aria-label={ar ? 'البحث باسم المستخدم أو الرمز' : 'Search by username or code'}
                  placeholder={ar ? 'اسم أو رمز صديق' : 'Username or code'}
                  value={handle}
                  onChange={(e) => invite(e.target.value)}
                />
                <button className="secondary" disabled={busy}>
                  {ar ? 'إضافة' : 'Add'}
                </button>
              </form>
              <Suggestions
                query={handle}
                busy={busy}
                exclude={friends.map((f) => f.username)}
                add={(n) => void connect(n)}
              />
              {friends.map((f) => (
                <div className="row" key={f.username}>
                  {f.username}
                  {f.accepted ? (
                    '✓'
                  ) : f.incoming ? (
                    <button className="secondary" onClick={() => connect(f.username)}>
                      {ar ? 'قبول' : 'Accept'}
                    </button>
                  ) : (
                    '…'
                  )}
                </div>
              ))}
            </section>
            <section className="panel stack">
              <h3>{ar ? 'المتصدرون' : 'Leaderboard'}</h3>
              <div className="segmented">
                {[false, true].map((f) => (
                  <button key={String(f)} aria-pressed={friendsOnly === f} onClick={() => scope(f)}>
                    {f ? (ar ? 'الأصدقاء' : 'Friends') : ar ? 'العالم' : 'Global'}
                  </button>
                ))}
              </div>
              <Scores players={scores} />
            </section>
            <section className="panel stack">
              <h3>{t('notifications')}</h3>
              {notices.map((n) => (
                <button
                  key={n.id}
                  className={n.seen ? 'muted' : 'secondary'}
                  onClick={() =>
                    run(async () => {
                      unwrap(await db.from('notifications').update({ seen: true }).eq('id', n.id))
                      if (n.kind === 'challenge') {
                        await rpc('join_room', { rid: n.body })
                        join(n.body)
                      }
                    })
                  }
                >
                  {n.kind === 'challenge'
                    ? ar
                      ? 'فتح التحدّي'
                      : 'Open challenge'
                    : n.body +
                      ' · ' +
                      (n.kind === 'request'
                        ? ar
                          ? 'طلب صداقة'
                          : 'Friend request'
                        : ar
                          ? 'قبل طلبك'
                          : 'Accepted')}
                </button>
              ))}
            </section>
          </div>
        </>
      )}
    </div>
  )
}
