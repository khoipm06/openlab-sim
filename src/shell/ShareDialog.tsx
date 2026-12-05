import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../i18n'
import type { SimInstance } from '../sims/types'

interface ShareDialogProps {
  sim: SimInstance | null
  open: boolean
  onClose: () => void
  buildUrl: () => string
}

export function ShareDialog({ sim, open, onClose, buildUrl }: ShareDialogProps) {
  const { t } = useI18n()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [link, setLink] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      setLink(sim ? buildUrl() : window.location.href)
      setCopied(false)
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open, sim, buildUrl])

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      closedby="any"
      className="m-auto w-[26rem] max-w-[calc(100dvw-2rem)] rounded-xl border border-line bg-panel p-5 text-ink backdrop:bg-black/60"
      aria-labelledby="share-title"
    >
      <h2 id="share-title" className="text-sm font-semibold">
        {t('share.title')}
      </h2>
      <p className="mt-1.5 text-xs leading-relaxed text-ink-faint">{t('share.body')}</p>
      <p role="status" aria-live="polite" className="sr-only">
        {copied ? t('share.copied') : ''}
      </p>

      <div className="mt-3 flex gap-2">
        <input
          type="text"
          readOnly
          value={link}
          onFocus={(event) => event.currentTarget.select()}
          className="mono-value min-w-0 flex-1 rounded-md border border-line bg-raised px-2.5 py-1.5 text-ink-soft"
        />
        <button
          type="button"
          formMethod="dialog"
          onClick={() => {
            navigator.clipboard
              .writeText(link)
              .then(() => setCopied(true))
              .catch(() => setCopied(false))
          }}
          className="min-h-6 shrink-0 rounded-md border border-accent bg-accent/15 px-3 py-1.5 text-xs font-medium text-accent hover:bg-accent/25"
        >
          {copied ? t('share.copied') : t('share.copy')}
        </button>
      </div>

      <div className="mt-4 flex justify-end">
        <button
          type="button"
          formMethod="dialog"
          onClick={onClose}
          className="rounded-md border border-line px-3 py-1.5 text-xs text-ink-soft hover:text-ink"
        >
          {t('share.close')}
        </button>
      </div>
    </dialog>
  )
}