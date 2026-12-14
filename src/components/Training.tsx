import { GoalEditor, savedGoals } from './Goals'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  BookOpenCheck,
  ChevronRight,
  ClipboardCheck,
  Flame,
  Grid2x2,
  Keyboard,
  Shield,
  Target,
  Timer,
  Check,
  Star,
  RefreshCw,
} from 'lucide-react'
import {
  daily,
  factQueue,
  grade,
  items,
  mastered,
  question,
  report,
  schedule,
  shuffle,
  xp,
  type Memory,
} from '../learning/engine'
import { type Club, type Item, type Mode, type Question, type Review } from '../model'
import { rules } from '../rules'
import { record } from '../storage/log'
import { Prompt, type Response } from './Prompt'
export interface StudyProps {
  clubs: Club[]
  cards: Map<string, Memory>
  events: Review[]
  now: number
}
type Style = 'choice' | 'write' | 'reverse' | 'facts'
type Drill = 'speed' | 'placement'
const styles = [
  ['choice', 'choose', Grid2x2],
  ['write', 'type', Keyboard],
  ['reverse', 'logo', Shield],
  ['facts', 'facts', BookOpenCheck],
] as const
function Exam({
  type,
  pool,
  finish,
  owner,
}: {
  type: Drill
  pool: Item[]
  finish: () => void
  owner: string
}) {
  const { t } = useTranslation()
  const [list] = useState(() =>
    shuffle(pool.filter((i) => i.crest?.era === 'current'))
      .slice(0, type === 'speed' ? pool.length : rules.placementSize)
      .map((item, i) => question(item, i % 2 ? 'reverse' : 'choice', pool)),
  )
  const [answers, set] = useState<Review[]>([])
  const [end] = useState(() => Date.now() + 60000)
  const [time, tick] = useState(60)
  useEffect(() => {
    if (type === 'speed') {
      const id = setInterval(() => tick(Math.max(0, Math.ceil((end - Date.now()) / 1000))), 250)
      return () => clearInterval(id)
    }
  }, [type, end])
  const q = list[answers.length]
  const misses = answers.filter((a) => !a.correct)
  const done = !q || time === 0
  return (
    <section className="panel">
      <div className="row">
        <h2>{t(type)}</h2>
        {!done && (
          <button className="secondary" onClick={finish}>
            {t('stop')}
          </button>
        )}
      </div>
      {done ? (
        <div className="stack centered">
          <h2>
            {t('result')}{' '}
            <bdi>
              {answers.length - misses.length} / {answers.length}
            </bdi>
          </h2>
          <p>{t(misses.length ? 'weak' : 'strong')}</p>
          <button className="primary" onClick={finish}>
            {t('resume')}
          </button>
        </div>
      ) : (
        <>
          <div className="row">
            <bdi>
              {answers.length + 1} / {list.length}
            </bdi>
            {type === 'speed' && (
              <strong>
                {time} {t('seconds')}
              </strong>
            )}
          </div>
          <Prompt
            key={q.id}
            q={q}
            exam
            busy={false}
            next={() => {}}
            submit={(answer) => {
              if (type === 'speed' && Date.now() >= end) return
              const results = [...answers, grade(q, answer, 0, Date.now())]
              if (type === 'placement' && results.length === list.length)
                localStorage.setItem(
                  'placement-' + owner,
                  JSON.stringify(results.filter((r) => !r.correct).map((r) => r.target)),
                )
              set(results)
            }}
          />
        </>
      )}
    </section>
  )
}
export function Training({ owner, clubs, cards, events, now }: StudyProps & { owner: string }) {
  const { t, i18n } = useTranslation()
  const [style, choose] = useState<Style>('choice')
  const [drill, train] = useState<Drill>()
  const [q, ask] = useState<Question>()
  const [feedback, show] = useState<Response>()
  const [busy, wait] = useState(false)
  const [error, fail] = useState(false)
  const pool = useMemo(() => items(clubs, cards), [clubs, cards])
  const stats = report(events, now)
  const [goals, setGoals] = useState(() => savedGoals(owner))
  const [reviewed, count] = useState(0)
  const paused = style !== 'facts' && goals.reviews > 0 && reviewed >= goals.reviews
  const fresh = daily(cards, now)
  const due = pool.filter((i) => cards.has(i.key) && +cards.get(i.key)!.card.due <= now).length
  const midnight = new Date(now)
  midnight.setHours(24, 0, 0, 0)
  const nextDue = Math.min(
    style !== 'facts' && goals.fresh > 0 && pool.some((i) => !cards.has(i.key))
      ? +midnight
      : Infinity,
    ...Array.from(cards.entries())
      .filter(
        ([k, c]) =>
          +c.card.due > now &&
          (style === 'facts'
            ? k.includes(':') && clubs.some((x) => x.id === k.split(':')[0])
            : pool.some((x) => x.key === k)),
      )
      .map(([, c]) => +c.card.due),
  )
  useEffect(() => {
    if (q || drill || paused) return
    const priority = [
      ...pool.filter((i) => i.crest?.license === 'Device').map((i) => i.key),
      ...JSON.parse(localStorage.getItem('placement-' + owner) ?? '[]'),
    ]
    if (style === 'facts') {
      const task = factQueue(clubs, cards, now)[0]
      if (task) ask(question(task.item, task.mode, items(clubs, cards, true)))
    } else {
      const item = schedule(pool, cards, now, priority, goals.fresh)[0]
      if (item) ask(question(item, style as Mode, pool, cards.get(item.key)))
    }
  }, [q, drill, style, cards, now, pool, clubs, owner, paused, goals])
  const next = () => {
    ask(undefined)
    show(undefined)
    fail(false)
  }
  async function submit(answer: string, hints: number) {
    if (!q || feedback || busy) return
    wait(true)
    const review = grade(q, answer, hints, Date.now())
    try {
      await record(owner, review)
      if (style !== 'facts' && cards.has(q.item.key)) count((n) => n + 1)
      show({ answer, correct: review.correct, earned: xp(review) })
      fail(false)
    } catch {
      fail(true)
    } finally {
      wait(false)
    }
  }
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now)
    date.setDate(date.getDate() + i - 6)
    return date
  })
  return (
    <div className="layout">
      <div className="study">
        {drill ? (
          <Exam
            type={drill}
            pool={pool}
            owner={owner}
            finish={() => {
              train(undefined)
              next()
            }}
          />
        ) : (
          <section className="panel quiz">
            <div className="segmented">
              {styles.map(([value, key, Icon]) => (
                <button
                  aria-pressed={style === value}
                  disabled={busy}
                  key={value}
                  onClick={() => {
                    if (style !== value) {
                      choose(value)
                      next()
                    }
                  }}
                >
                  <Icon size={18} />
                  {t(key)}
                </button>
              ))}
            </div>
            {q ? (
              <Prompt
                q={q}
                key={q.id}
                busy={busy || (!!feedback && !events.some((e) => e.id === q.id))}
                next={next}
                submit={submit}
                feedback={feedback}
                exam={false}
              />
            ) : paused ? (
              <div className="stack centered">
                <Check size={42} color="var(--green)" />
                <h2>{i18n.language === 'ar' ? 'اكتملت جولة المراجعة' : 'Review round complete'}</h2>
                <p>
                  {t('due')} · {due}
                </p>
                <button className="primary" onClick={() => count(0)}>
                  {t('resume')}
                </button>
              </div>
            ) : (
              <div className="stack centered">
                <Check size={42} color="var(--green)" />
                <h2>{t('ready')}</h2>
                {Number.isFinite(nextDue) && (
                  <p>
                    {t('later')} · {new Date(nextDue).toLocaleString(i18n.language)}
                  </p>
                )}
                {style !== 'facts' && (
                  <button className="primary" onClick={() => choose('facts')}>
                    {t('facts')}
                  </button>
                )}
              </div>
            )}
            {error && <p role="alert">{t('failed')}</p>}
          </section>
        )}
      </div>
      <aside className="stack">
        <section className="panel stack goal">
          <div className="row">
            <h3>
              <Target color="var(--green)" />
              {t('daily')}
            </h3>
            <strong dir="ltr">
              {fresh} / {goals.fresh}
            </strong>
          </div>
          <div className="meter">
            <div
              style={{
                width: (goals.fresh ? Math.min(100, (fresh / goals.fresh) * 100) : 0) + '%',
              }}
            />
          </div>
          <p className="muted text-sm">
            {t('goalNote')} · {goals.reviews || (i18n.language === 'ar' ? 'الكل' : 'All')}
          </p>
          <GoalEditor
            owner={owner}
            goals={goals}
            busy={busy || !!drill}
            save={(g) => {
              setGoals(g)
              count(0)
              if (!feedback) next()
            }}
          />
          <div className="row split">
            <span>
              <RefreshCw size={17} color="var(--blue)" />
              {t('due')}
            </span>
            <b>{due}</b>
          </div>
          <div className="row">
            <span>
              <Star size={18} color="var(--gold)" />
              {t('mastered')}
            </span>
            <b>{pool.filter((i) => mastered(cards.get(i.key))).length}</b>
          </div>
          <details className="guide">
            <summary>
              {i18n.language === 'ar' ? 'كيف أتقن الشعار؟' : 'How do I master a crest?'}
            </summary>
            <p>
              {i18n.language === 'ar'
                ? 'ارفع ثبات الذاكرة إلى 30 يومًا. في مراجعتين مستحقتين في يومين مختلفين، اكتب الاسم ثم اختر الشعار دون تلميحات.'
                : 'Reach 30 days of memory stability. On two separate days when the crest is due, type its name once and pick its crest once without hints.'}
            </p>
          </details>
        </section>
        <section className="panel stack">
          <div className="row">
            <h3>
              <Flame fill="#ff803c" color="#ffac42" />
              {t('streak')}
            </h3>
            <b>{stats.streak}</b>
          </div>
          <div className="week">
            {days.map((d, i) => (
              <div key={i}>
                <small>{d.toLocaleDateString(i18n.language, { weekday: 'narrow' })}</small>
                <span
                  className={
                    stats.days.has(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000)
                      ? 'active'
                      : ''
                  }
                >
                  {stats.days.has(
                    Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000,
                  ) ? (
                    <Check size={17} />
                  ) : (
                    d.getDate()
                  )}
                </span>
              </div>
            ))}
          </div>
        </section>
        {!drill && (
          <section className="drills">
            {(
              [
                ['placement', ClipboardCheck, 20, 'questions'],
                ['speed', Timer, 60, 'seconds'],
              ] as const
            ).map(([key, Icon, n, unit]) => (
              <button key={key} className="row" onClick={() => train(key)}>
                <span className="icon-box">
                  <Icon />
                </span>
                <span className="grow text-start">
                  {t(key)}
                  <small className="block">
                    {n} {t(unit)}
                  </small>
                </span>
                <ChevronRight className="flip" size={18} />
              </button>
            ))}
          </section>
        )}
      </aside>
    </div>
  )
}
