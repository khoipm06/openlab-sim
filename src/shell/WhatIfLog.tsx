import { useI18n } from '../i18n'
import { useShell } from '../state/store'

export function WhatIfLog() {
  const { t } = useI18n()
  const log = useShell((state) => state.log)
  const open = useShell((state) => state.logOpen)
  const toggleLog = useShell((state) => state.toggleLog)
  const clearLog = useShell((state) => state.clearLog)

  return (
    <section
      aria-label={t('shell.log')}
      className={`flex flex-col border-t border-line bg-panel ${open ? 'min-h-[9.5rem] flex-1' : ''}`}
    >
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <button
          type="button"
          onClick={toggleLog}
          aria-expanded={open}
          className="flex items-center gap-2 text-[0.6875rem] font-medium uppercase tracking-wide text-ink-faint hover:text-ink"
        >
          <span aria-hidden="true">{open ? '▾' : '▸'}</span>
          {t('shell.log')}
          <span className="mono-value text-ink-faint">{log.length}</span>
        </button>
        {open && log.length > 0 ? (
          <button
            type="button"
            onClick={clearLog}
            className="rounded border border-line px-2 py-0.5 text-[0.6875rem] text-ink-faint hover:text-ink"
          >
            {t('shell.log.clear')}
          </button>
        ) : null}
      </div>

      {open ? (
        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
          {log.length === 0 ? (
            <p className="px-1 py-3 text-xs leading-relaxed text-ink-faint">{t('shell.log.empty')}</p>
          ) : (
            <ol className="flex flex-col gap-1">
              {log.map((entry) => (
                <li key={entry.id} className="flex items-baseline gap-2 text-xs">
                  <span className="mono-value shrink-0 text-ink-faint">
                    {new Date(entry.at).toLocaleTimeString([], { hour12: false })}
                  </span>
                  <span className="shrink-0 text-ink-faint">{entry.simTitle}</span>
                  <span className="mono-value truncate text-ink-soft">{entry.message}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      ) : null}
    </section>
  )
}