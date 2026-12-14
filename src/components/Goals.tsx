import { Settings2, X } from 'lucide-react'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { rules } from '../rules'

export type Goals = { fresh: number; reviews: number }
const defaults: Goals = { fresh: rules.newPerDay, reviews: 0 }
const valid = (n: number) => Number.isInteger(n) && n >= 0 && n <= 999
export function savedGoals(owner: string): Goals {
  try {
    const g = JSON.parse(localStorage.getItem('goals:' + owner) || 'null')
    if (valid(g?.fresh) && valid(g?.reviews)) return g
  } catch {
    /* Ignore damaged device preferences. */
  }
  return defaults
}
export function GoalEditor({
  owner,
  goals,
  save,
  busy,
}: {
  owner: string
  goals: Goals
  save: (g: Goals) => void
  busy: boolean
}) {
  const ar = useTranslation().i18n.language === 'ar'
  const ref = useRef<HTMLDialogElement>(null)
  const label = ar ? 'تعديل عدد الشعارات' : 'Adjust crest counts'
  return (
    <>
      <button
        className="secondary"
        disabled={busy}
        onClick={() => {
          ref.current!.querySelector('form')!.reset()
          ref.current!.showModal()
        }}
      >
        <Settings2 size={18} />
        {label}
      </button>
      <dialog ref={ref} className="panel preferences" aria-labelledby="goalTitle">
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            const form = new FormData(e.currentTarget)
            const fresh = Number(form.get('fresh')),
              reviews = Number(form.get('reviews'))
            if (valid(fresh) && valid(reviews)) {
              localStorage.setItem('goals:' + owner, JSON.stringify({ fresh, reviews }))
              save({ fresh, reviews })
              ref.current!.close()
            }
          }}
        >
          <div className="row">
            <h2 id="goalTitle">{label}</h2>
            <button
              type="button"
              aria-label={ar ? 'إغلاق' : 'Close'}
              onClick={() => ref.current!.close()}
            >
              <X />
            </button>
          </div>
          <label className="row">
            {ar ? 'شعارات جديدة يوميًا' : 'New crests per day'}
            <input
              dir="ltr"
              required
              name="fresh"
              inputMode="numeric"
              type="number"
              min="0"
              max="999"
              defaultValue={goals.fresh}
            />
          </label>
          <p className="muted text-sm">
            {ar ? 'اختر 0 للتركيز على المراجعات فقط.' : 'Choose 0 to focus on reviews only.'}
          </p>
          <label className="row">
            {ar ? 'مراجعات مستحقة في الجولة' : 'Due reviews per round'}
            <input
              dir="ltr"
              required
              name="reviews"
              inputMode="numeric"
              type="number"
              min="0"
              max="999"
              defaultValue={goals.reviews}
            />
          </label>
          <p className="muted text-sm">
            {ar
              ? 'اختر 0 لمراجعة كل المستحق. يبقى ما لم تراجعه في انتظارك.'
              : 'Choose 0 for all due reviews. Unfinished reviews stay due.'}
          </p>
          <button className="primary">{ar ? 'حفظ على هذا الجهاز' : 'Save on this device'}</button>
        </form>
      </dialog>
    </>
  )
}
