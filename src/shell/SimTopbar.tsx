import { useI18n } from '../i18n'
import { useShell } from '../state/store'
import type { Experiment } from '../content/experiments'

interface SimTopbarProps {
  experiment: Experiment
  engineTitle: string
  onShare: () => void
  onReset: () => void
  onOpenLibrary: () => void
}

export function SimTopbar({ experiment, engineTitle, onShare, onReset, onOpenLibrary }: SimTopbarProps) {
  const { t } = useI18n()
  const sandbox = useShell((state) => state.sandbox)
  const setSandbox = useShell((state) => state.setSandbox)
  const running = useShell((state) => state.running)
  const setRunning = useShell((state) => state.setRunning)

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenLibrary}
          className="rounded-md border border-line bg-raised px-2 py-1 text-xs text-ink-soft lg:hidden"
        >
          {t('nav.open')}
        </button>
        <div className="min-w-0">
          <p className="text-[0.6875rem] uppercase tracking-wide text-ink-faint">{engineTitle}</p>
          <h1 className="truncate text-base font-semibold tracking-tight text-ink">{experiment.title}</h1>
          <p className="mt-0.5 truncate text-xs text-ink-faint">{experiment.summary}</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <label
          className={`flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs transition-colors ${
            sandbox ? 'border-accent bg-accent/10 text-accent' : 'border-line bg-raised text-ink-soft'
          }`}
          title={t('shell.sandbox.hint')}
        >
          <input
            type="checkbox"
            className="switch"
            checked={sandbox}
            onChange={(event) => setSandbox(event.target.checked)}
            {...({ switch: '' } as Record<string, string>)}
          />
          <span className="font-medium">{t('shell.sandbox')}</span>
        </label>

        <button
          type="button"
          onClick={() => setRunning(!running)}
          className="rounded-md border border-line bg-raised px-2.5 py-1.5 text-xs text-ink-soft hover:text-ink"
        >
          {running ? t('shell.pause') : t('shell.play')}
        </button>
        <button
          type="button"
          onClick={onReset}
          className="rounded-md border border-line bg-raised px-2.5 py-1.5 text-xs text-ink-soft hover:text-ink"
        >
          {t('shell.reset')}
        </button>
        <button
          type="button"
          onClick={onShare}
          className="rounded-md border border-line bg-raised px-2.5 py-1.5 text-xs text-ink-soft hover:text-ink"
        >
          {t('shell.share')}
        </button>
      </div>
    </header>
  )
}