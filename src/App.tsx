import { useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from './i18n'
import { LibrarySidebar } from './shell/LibrarySidebar'
import { SimTopbar } from './shell/SimTopbar'
import { WhatIfLog } from './shell/WhatIfLog'
import { ControlsPanel } from './shell/ControlsPanel'
import { MeasurementsPanel } from './shell/MeasurementsPanel'
import { ChallengesPanel } from './shell/ChallengesPanel'
import { LessonPanel } from './shell/LessonPanel'
import { ShareDialog } from './shell/ShareDialog'
import { parseLocation, shareSceneUrl } from './shell/share'
import { useShell } from './state/store'
import { hasSim, loadSim, type SimModule } from './sims/registry'
import type { SimInstance } from './sims/types'
import { ENGINE_TITLES, EXPERIMENTS, experimentById } from './content/experiments'
import './sims'

const LOG_KEY = 'openlab-sim:experiment-log'

function Shell() {
  const { t } = useI18n()
  const activeExperimentId = useShell((state) => state.activeExperimentId)
  const setActiveExperiment = useShell((state) => state.setActiveExperiment)
  const sandbox = useShell((state) => state.sandbox)
  const running = useShell((state) => state.running)
  const log = useShell((state) => state.log)
  const addLog = useShell((state) => state.addLog)

  const [module, setModule] = useState<SimModule | null>(null)
  const [sim, setSim] = useState<SimInstance | null>(null)
  const [shareOpen, setShareOpen] = useState(false)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const libraryRef = useRef<HTMLDialogElement>(null)

  // The mobile library is a real modal: backdrop, focus containment, Esc.
  useEffect(() => {
    const dialog = libraryRef.current
    if (!dialog) return
    if (libraryOpen && !dialog.open) dialog.showModal()
    else if (!libraryOpen && dialog.open) dialog.close()
  }, [libraryOpen])

  const experiment = useMemo(() => experimentById(activeExperimentId), [activeExperimentId])

  // Load the engine and build the core with the experiment's parameters applied.
  useEffect(() => {
    if (!experiment) return
    let cancelled = false
    setSim(null)
    loadSim(experiment.engine).then((loaded) => {
      if (cancelled) return
      const instance = loaded.createSim({ sandbox })
      for (const [key, value] of Object.entries(experiment.params)) {
        instance.setParam(key, value)
      }
      const { state } = parseLocation()
      if (state && (!experiment || state.exp === experiment.id)) instance.deserialize(state)
      setModule(loaded)
      setSim(instance)
    })
    return () => {
      cancelled = true
    }
  }, [experiment, sandbox])

  // Deep link: ?exp=<id> or ?sim=<engine> selects the entry point.
  useEffect(() => {
    const { simId, exp } = parseLocation()
    if (exp && experimentById(exp)) setActiveExperiment(exp)
    else if (simId && hasSim(simId)) {
      const first = EXPERIMENTS.find((entry) => entry.engine === simId)
      if (first) setActiveExperiment(first.id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keep the URL sharable without polluting history.
  useEffect(() => {
    const url = new URL(window.location.href)
    url.searchParams.set('exp', activeExperimentId)
    window.history.replaceState(null, '', url.toString())
  }, [activeExperimentId])

  // Restore the experiment log once, then persist it.
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(LOG_KEY)
      if (!stored) return
      const entries = JSON.parse(stored) as Array<Parameters<typeof addLog>[0]>
      for (const entry of entries.reverse()) addLog(entry)
    } catch {
      // ignore malformed local storage
    }
  }, [addLog])

  useEffect(() => {
    try {
      window.localStorage.setItem(LOG_KEY, JSON.stringify(log.slice(0, 100)))
    } catch {
      // storage full or unavailable — the log stays in memory
    }
  }, [log])

  const manifest = module?.manifest

  const resetSim = () => {
    if (!sim || !experiment) return
    const seed = Math.floor(Math.random() * 100_000) + 1
    sim.reset(seed)
    for (const [key, value] of Object.entries(experiment.params)) sim.setParam(key, value)
    addLog({
      simId: experiment.id,
      simTitle: experiment.title,
      message: `Reset with seed ${seed}`,
      state: { ...sim.params },
    })
  }

  return (
    <div className="grid h-dvh grid-cols-1 grid-rows-[minmax(0,1fr)_auto] overflow-hidden bg-canvas text-ink lg:grid-cols-[17rem_minmax(0,1fr)_21rem] lg:grid-rows-1">
      <a href="#stage" className="skip-link">
        Skip to simulation
      </a>
      <div className="hidden min-h-0 lg:block">
        <LibrarySidebar />
      </div>

      <main className="flex min-h-0 min-w-0 flex-col">
        {experiment ? (
          <SimTopbar
            experiment={experiment}
            engineTitle={ENGINE_TITLES[experiment.engine] ?? experiment.engine}
            onShare={() => setShareOpen(true)}
            onReset={resetSim}
            onOpenLibrary={() => setLibraryOpen(true)}
          />
        ) : (
          <div className="border-b border-line px-4 py-3 text-sm text-ink-faint">{t('app.name')}</div>
        )}

        <div id="stage" tabIndex={-1} className="relative min-h-0 flex-1 overflow-hidden bg-canvas stage-grid">
          {sim && module ? <module.View sim={sim} sandbox={sandbox} running={running} /> : null}
          {!sim ? <div className="grid h-full place-items-center text-xs text-ink-faint">…</div> : null}
        </div>

        <WhatIfLog />
      </main>

      <aside className="min-h-0 max-h-[45dvh] overflow-y-auto border-t border-line bg-panel p-4 lg:max-h-none lg:border-l lg:border-t-0">
        {manifest && sim && experiment ? (
          <div className="flex flex-col gap-6">
            <LessonPanel experiment={experiment} />
            <ControlsPanel sim={sim} manifest={manifest} extraControls={module?.ExtraControls} />
            <MeasurementsPanel sim={sim} />
            <ChallengesPanel sim={sim} tasks={module?.tasks ?? []} />
          </div>
        ) : null}
      </aside>

      <dialog
        ref={libraryRef}
        onClose={() => setLibraryOpen(false)}
        closedby="any"
        className="m-auto h-[80dvh] w-[min(22rem,calc(100dvw-2rem))] rounded-xl border border-line bg-panel p-0 backdrop:bg-black/60"
      >
        <div className="flex items-center justify-between border-b border-line px-3 py-2">
          <span className="text-xs uppercase tracking-wide text-ink-faint">{t('nav.label')}</span>
          <button
            type="button"
            onClick={() => setLibraryOpen(false)}
            className="rounded border border-line px-2 py-1 text-xs text-ink-soft hover:text-ink"
          >
            {t('nav.close')}
          </button>
        </div>
        <LibrarySidebar />
      </dialog>

      {experiment ? (
        <ShareDialog
          sim={sim}
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          buildUrl={() => (sim ? shareSceneUrl(experiment.id, sim.serialize()) : window.location.href)}
        />
      ) : null}
    </div>
  )
}

export function App() {
  return <Shell />
}