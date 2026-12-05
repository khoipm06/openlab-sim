import { useI18n } from '../i18n'
import { useReadout } from '../sims/shared/loop'
import type { SimInstance } from '../sims/types'

export function MeasurementsPanel({ sim }: { sim: SimInstance }) {
  const { t } = useI18n()
  const readout = useReadout(sim, 10)
  const entries = Object.entries(readout)
  const unstable = readout.state === 'unstable'

  return (
    <section aria-label={t('shell.measurements')} className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[0.6875rem] font-medium uppercase tracking-wide text-ink-faint">
          {t('shell.measurements')}
        </h2>
        <span className="mono-value text-ink-faint">10 Hz</span>
      </div>

      {unstable ? (
        <p className="rounded-md border border-warn/40 bg-warn/10 px-2.5 py-1.5 text-[0.6875rem] text-warn">
          Parameters have no physical solution — the model is reporting unstable behaviour.
        </p>
      ) : null}

      <dl className="grid grid-cols-1 gap-x-4 gap-y-1">
        {entries.map(([key, value]) => (
          <div key={key} className="flex items-baseline justify-between gap-3 border-b border-line/60 py-1 last:border-0">
            <dt className="truncate text-xs text-ink-faint">{key.replace(/([A-Z])/g, ' $1').toLowerCase()}</dt>
            <dd className="mono-value shrink-0 text-ink">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
