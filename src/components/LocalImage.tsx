import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ImagePlus, Trash2 } from 'lucide-react'
import { saveArtwork } from '../storage/artwork'
import { db } from '../storage/log'

export function LocalImage({ owner, id, added }: { owner: string; id: string; added: boolean }) {
  const ar = useTranslation().i18n.language === 'ar'
  const [error, fail] = useState(false)
  const [busy, wait] = useState(false)
  const [confirm, ask] = useState(false)
  async function run(action: () => Promise<unknown>) {
    try {
      fail(false)
      wait(true)
      await action()
      ask(false)
    } catch {
      fail(true)
    } finally {
      wait(false)
    }
  }
  return (
    <div className="stack">
      <p className="muted text-sm">
        {added
          ? ar
            ? 'هذه الصورة محفوظة على جهازك فقط وتُستخدم في التدريب.'
            : 'This image is used for practice on this device only.'
          : ar
            ? 'لم يُوثّق إذن نشر الشعار. يمكنك استخدام صورة تملك حق استخدامها للتدريب على هذا الجهاز فقط.'
            : 'Publication rights are unverified. Add an image you have permission to use for practice on this device only.'}
      </p>
      {added ? (
        <div className="row">
          <button
            className="secondary"
            disabled={busy}
            onClick={() =>
              confirm ? run(() => db.images.where({ owner, club: id }).delete()) : ask(true)
            }
          >
            <Trash2 size={16} />
            {confirm
              ? ar
                ? 'تأكيد إزالة الصورة'
                : 'Confirm removal'
              : ar
                ? 'إزالة الصورة'
                : 'Remove image'}
          </button>
          {confirm && <button onClick={() => ask(false)}>{ar ? 'إلغاء' : 'Cancel'}</button>}
        </div>
      ) : (
        <label className="secondary add-image">
          <ImagePlus size={17} />
          {ar ? 'إضافة صورة من الجهاز' : 'Add image from device'}
          <input
            type="file"
            className="sr-only"
            disabled={busy}
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) void run(() => saveArtwork(file, owner, id))
            }}
          />
        </label>
      )}
      {error && (
        <p role="alert">
          {ar
            ? 'تعذّر الحفظ. جرّب صورة PNG أو JPG أو WebP حتى 2 ميغابايت و4096 بكسل.'
            : 'Could not save. Use PNG, JPG or WebP up to 2 MB and 4096 pixels.'}
        </p>
      )}
    </div>
  )
}
