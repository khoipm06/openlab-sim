import { useEffect, useRef } from 'react'
import { useI18n, formatNumber } from '../i18n'
import { useShell } from '../state/store'
import { useSimVersion } from '../sims/shared/loop'
import type { ControlSpec, SimInstance, SimManifest } from '../sims/types'

interface ControlsPanelProps {
  sim: SimInstance
  manifest: SimManifest
  extraControls?: React.ComponentType<{ sim: SimInstance; sandbox: boolean }>
}

function Control({ sim, spec, sandbox, titleKey }: { sim: SimInstance; spec: ControlSpec; sandbox: boolean; titleKey: string }) {
  const addLog = useShell((state) => state.addLog)
  const { t } = useI18n()
  const version = useSimVersion(sim)
  void version

  const min = sandbox && spec.sandboxMin !== undefined ? spec.sandboxMin : spec.min
  const max = sandbox && spec.sandboxMax !== undefined ? spec.sandboxMax : spec.max
  const raw = sim.params[spec.id]
  const value = typeof raw === 'number' ? Math.min(max, Math.max(min, raw)) : min

  // The simulation core is the single source of truth: one input event, one
  // parameter write. The experiment-log entry is written once the value settles
  // so a drag produces one entry instead of one per frame.
  const settle = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(settle.current), [])

  const write = (next: number) => {
    sim.setParam(spec.id, next)
    window.clearTimeout(settle.current)
    settle.current = window.setTimeout(() => {
      addLog({
        simId: spec.id,
        simTitle: t(titleKey),
        message: sim.describeChange(spec.id, next),
        state: { ...sim.params },
      })
    }, 250)
  }

  if (spec.kind === 'boolean') {
    return (
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={`control-${spec.id}`} className="text-xs text-ink-soft">
          {spec.label}
        </label>
        <input
          id={`control-${spec.id}`}
          type="checkbox"
          checked={value > 0.5}
          onChange={(event) => write(event.target.checked ? 1 : 0)}
          className="switch"
          {...({ switch: '' } as Record<string, string>)}
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={`control-${spec.id}`} className="flex items-baseline justify-between text-xs">
        <span className="text-ink-soft">{spec.label}</span>
        <span className="mono-value text-ink">
          {formatNumber(value, spec.kind === 'integer' ? 0 : 2)}
          {spec.unit ? <span className="text-ink-faint"> {spec.unit}</span> : null}
        </span>
      </label>
      <input
        id={`control-${spec.id}`}
        type="range"
        className="control-slider"
        min={min}
        max={max}
        step={spec.step}
        value={value}
        onChange={(event) => write(Number(event.target.value))}
      />
    </div>
  )
}

export function ControlsPanel({ sim, manifest, extraControls: ExtraControls }: ControlsPanelProps) {
  const { t } = useI18n()
  const sandbox = useShell((state) => state.sandbox)
  useSimVersion(sim)

  return (
    <section aria-label={t('shell.controls')} className="flex flex-col gap-4">
      <h2 className="text-[0.6875rem] font-medium uppercase tracking-wide text-ink-faint">{t('shell.controls')}</h2>

      <div className="flex flex-col gap-3.5">
        {manifest.controls.map((spec) => (
          <Control key={spec.id} sim={sim} spec={spec} sandbox={sandbox} titleKey={manifest.titleKey} />
        ))}
      </div>

      {sandbox ? (
        <p className="rounded-md border border-accent/40 bg-accent/10 px-2.5 py-2 text-[0.6875rem] leading-relaxed text-accent">
          {t('sandbox.on')}
        </p>
      ) : null}

      {sandbox && ExtraControls ? <ExtraControls sim={sim} sandbox={sandbox} /> : null}
    </section>
  )
}