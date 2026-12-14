import { LocalImage } from './LocalImage'
import { ImageOff } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LockKeyhole, Search, ShieldCheck, Trophy } from 'lucide-react'
import { country, imagePath, isFact, label, type Lang } from '../model'
import { mastered, names, normalize, report } from '../learning/engine'
import type { StudyProps } from './Training'
export function Library({ clubs, cards, owner }: StudyProps & { owner: string }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language as Lang
  const [query, search] = useState('')
  const [region, filter] = useState('all')
  const ar = lang === 'ar'
  const [nation, pick] = useState('')
  const [opened, open] = useState('')
  const term = normalize(query)
  const scope = clubs.filter(
    (c) => region === 'all' || (region === 'crestOnly' ? c.crests.length : c.region === region),
  )
  const countries = [...new Set(scope.map((c) => c.country))].sort((a, b) =>
    country(a, lang).localeCompare(country(b, lang), lang),
  )
  const results = scope
    .filter(
      (c) =>
        (!nation || nation === c.country) &&
        (!term || names(c).some((n) => normalize(n).includes(term))),
    )
    .sort((a, b) => Number(!!b.crests.length) - Number(!!a.crests.length))
  const visible = results.filter((c) => c.crests.length).length
  return (
    <div className="stack">
      <div className="toolbar">
        <label>
          <Search size={19} />
          <input
            type="search"
            aria-label={t('search')}
            value={query}
            placeholder={t('search')}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <div className="segmented">
          {['all', 'EU', 'GCC', 'crestOnly'].map((r) => (
            <button
              key={r}
              aria-pressed={r === region}
              onClick={() => {
                filter(r)
                pick('')
              }}
            >
              {t(r)}
            </button>
          ))}
        </div>
        <select
          aria-label={ar ? 'تصفية بالدولة' : 'Filter by country'}
          value={nation}
          onChange={(e) => pick(e.target.value)}
        >
          <option value="">{ar ? 'كل الدول' : 'All countries'}</option>
          {countries.map((code) => (
            <option key={code} value={code}>
              {country(code, lang)}
            </option>
          ))}
        </select>
      </div>
      <div className="row flex-wrap muted text-sm">
        <span>
          {ar ? 'عدد الأندية' : 'Clubs'} · <strong>{results.length}</strong>
        </span>
        <span>
          {t('crestOnly')} · {visible}
        </span>
      </div>
      {!results.length && <p>{t('noMatch')}</p>}
      <div className="library">
        {results.map((c) => (
          <details
            key={c.id}
            className="panel"
            name="clubs"
            onToggle={(e) => {
              if (e.currentTarget.open) open(c.id)
            }}
          >
            <summary>
              <span className={c.crests.length ? 'crest' : 'crest empty'}>
                {c.crests.length ? (
                  <img alt="" src={imagePath(c.crests[0])} />
                ) : (
                  <ImageOff size={22} aria-hidden />
                )}
              </span>
              <div className="grow">
                <h3>{c[lang]}</h3>
                <small>
                  {country(c.country, lang)}
                  {c.league && (
                    <>
                      {' '}
                      · <bdi>{c.league}</bdi>
                    </>
                  )}
                </small>
                {!c.crests.length && (
                  <small className="block muted">{ar ? 'معلومات فقط' : 'Facts only'}</small>
                )}
                {c.crests[0]?.license === 'Device' && (
                  <small className="block text-emerald-300">
                    {ar ? 'صورة من الجهاز' : 'Device image'}
                  </small>
                )}
              </div>
              {mastered(cards.get(c.id)) && <ShieldCheck color="var(--green)" />}
            </summary>
            <div className="stack split">
              <bdi>{c[lang === 'ar' ? 'en' : 'ar']}</bdi>
              {(c.founded || c.stadium) && (
                <bdi>{[c.founded, c.stadium].filter(Boolean).join(' · ')}</bdi>
              )}
              {opened === c.id && (!c.crests.length || c.crests[0].license === 'Device') && (
                <LocalImage owner={owner} id={c.id} added={!!c.crests.length} />
              )}
              <a href={c.source} target="_blank" rel="noreferrer">
                {t('source')} · {c.checked}
              </a>
              {c.crests
                .filter((x) => x.license !== 'Device')
                .map((x, i) =>
                  i && !mastered(cards.get(c.id)) ? (
                    <small key={x.era}>
                      <LockKeyhole size={16} className="inline" /> {x.era} · {t('lock')}
                    </small>
                  ) : (
                    <a href={x.source} target="_blank" rel="noreferrer" key={x.era}>
                      {i > 0 && <img alt={x.era} src={imagePath(x)} width="60" />}
                      {t('rights')} · {x.license} {i > 0 && x.era}
                    </a>
                  ),
                )}
            </div>
          </details>
        ))}
      </div>
    </div>
  )
}
export function Stats({ clubs, cards, events, now }: StudyProps) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language as Lang
  const stats = report(events, now)
  const masteredCount = Array.from(cards).filter(([k, c]) => !k.includes(':') && mastered(c)).length
  const mistakes = events
    .filter((e) => !e.correct)
    .slice(-15)
    .reverse()
  return (
    <div className="stack">
      <div className="metrics">
        {Object.entries({
          reviews: events.length,
          accuracy: stats.accuracy + '%',
          mastered: masteredCount,
          streak: stats.streak,
          xp: stats.points,
          level: stats.level,
        }).map(([k, v]) => (
          <div key={k}>
            <bdi>{v}</bdi>
            <small>{t(k)}</small>
          </div>
        ))}
      </div>
      <div className="panel stack">
        <h2>{t('achievements')}</h2>
        <div className="awards">
          {Object.entries({
            rookie: stats.correct > 0,
            ten: stats.correct >= 10,
            week: stats.streak >= 7,
            expert: masteredCount > 0,
          }).map(([k, v]) => (
            <span key={k} className={v ? 'earned' : ''}>
              <Trophy />
              {t(k)}
            </span>
          ))}
        </div>
      </div>
      <div className="panel stack">
        <h2>{t('mistakes')}</h2>
        {!mistakes.length && <p className="muted">{t('noMistakes')}</p>}
        {mistakes.map((e) => {
          const c = clubs.find((x) => x.id === e.target.split(/[:@]/)[0])
          if (!c) return null
          const other = clubs.find((x) => x.id === e.mistake)
          return (
            <div className="row split flex-wrap" key={e.id}>
              <span>
                {c.crests[0] && (
                  <img
                    width="36"
                    alt=""
                    src={imagePath(
                      c.crests.find((x) => e.target.endsWith('@' + x.era)) ?? c.crests[0],
                    )}
                  />
                )}
                {c[lang]}{' '}
                {isFact(e.mode) && <bdi>· {label({ club: c, key: c.id }, e.mode, lang)}</bdi>}
              </span>
              <small>
                {t('yourAnswer')} ·{' '}
                <bdi>
                  {other
                    ? label({ club: other, key: other.id }, e.mode, lang)
                    : (e.mistake ?? t('skip'))}
                </bdi>
              </small>
            </div>
          )
        })}
      </div>
    </div>
  )
}
