import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowRight, Check, Lightbulb, X } from 'lucide-react'
import { country, isFact, label, type Lang, type Question, type Item } from '../model'
import { Badge } from './Crest'
import { Stadium } from './Stadium'
export type Response = { correct: boolean; answer: string; earned: number }
export function Prompt({
  q,
  submit,
  next,
  feedback,
  busy,
  exam,
}: {
  q: Question
  submit: (answer: string, hints: number) => void
  next: () => void
  feedback?: Response
  busy: boolean
  exam: boolean
}) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language as Lang
  const [hints, hint] = useState(0)
  const [input, setInput] = useState('')
  const { item, mode, options, mask } = q
  const { club, crest } = item
  const disabled = busy || !!feedback
  const eliminated = options.filter((o) => o.key !== item.key).slice(0, Math.max(0, hints - 1))
  const pick = (o: Item) => {
    if (!disabled && !eliminated.includes(o)) submit(o.key, hints)
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        document.querySelector('dialog[open]') ||
        e.target instanceof HTMLInputElement ||
        e.metaKey ||
        e.altKey ||
        e.ctrlKey ||
        e.repeat
      )
        return
      if (feedback && !busy && e.key === 'Enter') {
        e.preventDefault()
        next()
      } else if (!disabled && mode !== 'write' && /^[1-4]$/.test(e.key) && options[+e.key - 1])
        pick(options[+e.key - 1])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  const fact = isFact(mode)
  const value = label(item, mode, lang)
  const clue = fact
    ? [club[lang === 'en' ? 'ar' : 'en'], value.slice(0, 1) + '…', value.slice(0, 2) + '…']
    : [
        country(club.country, lang),
        club.league ?? club[lang === 'ar' ? 'en' : 'ar'].slice(0, 1) + '…',
        mode === 'reverse'
          ? (club.founded ?? club[lang === 'ar' ? 'en' : 'ar'])
          : t('first') + ' · ' + club[lang].slice(0, 3),
      ]
  const historic = crest && crest.era !== 'current'
  return (
    <div className="prompt">
      <div className="flex items-center justify-between gap-2 prompt-title">
        <h2>{t(mode)}</h2>
        {!exam && !disabled && (
          <button className="hint" onClick={() => hint((n) => n + 1)} disabled={hints === 3}>
            <Lightbulb size={19} />
            {t('hint')}
            {hints > 0 && ' ' + hints + '/3'}
          </button>
        )}
      </div>
      <Stadium>
        {mode === 'reverse' || fact ? (
          <div className="club-name">{club[lang]}</div>
        ) : (
          <Badge item={item} mask={feedback ? 0 : Math.max(0, mask - hints)} />
        )}
        {historic && <small className="era">{crest.era}</small>}
      </Stadium>
      {!!hints && !feedback && (
        <div className="clues">
          {clue.slice(0, hints).map((v, i) => (
            <bdi key={i}>{v}</bdi>
          ))}
        </div>
      )}
      {mode === 'write' ? (
        <form
          className="write-line"
          onSubmit={(e) => {
            e.preventDefault()
            if (input.trim() && !disabled) submit(input, hints)
          }}
        >
          <input
            autoFocus
            value={input}
            maxLength={80}
            dir="auto"
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('placeholder')}
            aria-label={t('write')}
            disabled={disabled}
          />
          <button className="primary" disabled={disabled || !input.trim()}>
            {t('check')}
          </button>
        </form>
      ) : (
        <div className="answers">
          {options.map((o, i) => {
            const correct = feedback && o.key === item.key
            const wrong = feedback && !correct && o.key === feedback.answer
            return (
              <button
                data-index={i + 1}
                key={o.key}
                className={
                  'answer ' +
                  (correct ? 'right' : wrong ? 'wrong' : eliminated.includes(o) ? 'eliminated' : '')
                }
                disabled={disabled || eliminated.includes(o)}
                onClick={() => pick(o)}
              >
                <kbd>{correct ? <Check /> : wrong ? <X /> : i + 1}</kbd>
                {mode === 'reverse' ? <Badge item={o} /> : <bdi>{label(o, mode, lang)}</bdi>}
              </button>
            )
          })}
        </div>
      )}
      {feedback ? (
        <section role="status" className={'feedback ' + (feedback.correct ? 'right' : 'wrong')}>
          <div>
            <strong>
              {feedback.correct ? t('correct') : t('wrong')} · <bdi>{label(item, mode, lang)}</bdi>{' '}
              {feedback.earned > 0 && <bdi>+{feedback.earned} XP</bdi>}
            </strong>
            <p>
              {[club[lang], country(club.country, lang), club.league, club.founded, club.stadium]
                .filter(Boolean)
                .map((v) => (
                  <bdi key={v}>{v}</bdi>
                ))}
            </p>
          </div>
          <button autoFocus disabled={busy} className="primary" onClick={next}>
            {t('next')}
            <ArrowRight className="flip" size={18} />
          </button>
        </section>
      ) : (
        <button className="skip" disabled={disabled} onClick={() => submit('', hints)}>
          {t('skip')}
        </button>
      )}
    </div>
  )
}
