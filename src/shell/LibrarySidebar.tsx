import { useMemo } from 'react'
import { useI18n } from '../i18n'
import { useShell } from '../state/store'
import { ENGINE_ORDER, EXPERIMENTS, ENGINE_TITLES, catalogStandards } from '../content/experiments'
import type { Subject } from '../sims/types'

const SUBJECTS: Subject[] = ['physics', 'chemistry', 'biology', 'math']
const GRADES = ['9-10', '11-12', 'university']

function matches(query: string, values: string[]) {
  return values.some((value) => value.toLowerCase().includes(query))
}

export function LibrarySidebar() {
  const { t } = useI18n()
  const filters = useShell((state) => state.filters)
  const setFilter = useShell((state) => state.setFilter)
  const activeId = useShell((state) => state.activeExperimentId)
  const setActiveExperiment = useShell((state) => state.setActiveExperiment)

  const groups = useMemo(() => {
    const query = filters.query.trim().toLowerCase()
    const visible = EXPERIMENTS.filter((experiment) => {
      if (filters.subject !== 'all' && experiment.subject !== filters.subject) return false
      if (filters.grade !== 'all' && !experiment.gradeBands.includes(filters.grade)) return false
      if (filters.standard !== 'all') {
        const wanted = filters.standard.split(':')[0]
        if (!experiment.curriculum.some((ref) => ref.standard === wanted)) return false
      }
      if (query && !matches(query, [experiment.title, experiment.summary, ...experiment.topics])) return false
      return true
    })
    return ENGINE_ORDER.map((engine) => ({
      engine,
      title: ENGINE_TITLES[engine] ?? engine,
      items: visible.filter((experiment) => experiment.engine === engine),
    })).filter((group) => group.items.length > 0)
  }, [filters])

  const standards = useMemo(() => {
    const unique = new Map<string, string>()
    for (const entry of catalogStandards()) unique.set(entry.standard, entry.standard)
    return [...unique.keys()]
  }, [])

  return (
    <nav aria-label={t('nav.label')} className="flex h-full min-h-0 flex-col gap-4 border-e border-line bg-panel">
      <div className="px-4 pt-4">
        <p className="font-mono text-[0.8125rem] tracking-tight text-ink whitespace-nowrap">{t('app.name')}</p>
        <p className="mt-1 text-xs leading-relaxed text-ink-faint">{t('app.tagline')}</p>
        <p className="mt-2 text-[0.6875rem] text-ink-faint">
          {EXPERIMENTS.length} experiments across {ENGINE_ORDER.length} engines
        </p>
      </div>

      <search className="px-4">
        <label className="sr-only" htmlFor="sim-search">
          {t('nav.search')}
        </label>
        <input
          id="sim-search"
          type="search"
          value={filters.query}
          placeholder={t('nav.search')}
          onChange={(event) => setFilter('query', event.target.value)}
          className="w-full rounded-md border border-line bg-raised px-2.5 py-1.5 text-sm text-ink placeholder:text-ink-faint focus:border-accent"
        />
      </search>

      <div className="flex flex-wrap gap-1.5 px-4">
        <button
          type="button"
          aria-pressed={filters.subject === 'all'}
          onClick={() => setFilter('subject', 'all')}
          className={`chip ${filters.subject === 'all' ? 'chip-active' : ''}`}
        >
          {t('nav.all')}
        </button>
        {SUBJECTS.map((subject) => (
          <button
            key={subject}
            type="button"
            aria-pressed={filters.subject === subject}
            onClick={() => setFilter('subject', subject)}
            className={`chip ${filters.subject === subject ? 'chip-active' : ''}`}
          >
            {t(`subject.${subject}`)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2 px-4">
        <label className="flex flex-col gap-1">
          <span className="text-[0.6875rem] uppercase tracking-wide text-ink-faint">{t('nav.filter.grade')}</span>
          <select
            value={filters.grade}
            onChange={(event) => setFilter('grade', event.target.value)}
            className="rounded-md border border-line bg-raised px-2 py-1 text-xs text-ink"
          >
            <option value="all">{t('nav.all')}</option>
            {GRADES.map((grade) => (
              <option key={grade} value={grade}>
                {t(`grade.${grade}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[0.6875rem] uppercase tracking-wide text-ink-faint">
            {t('nav.filter.standard')}
          </span>
          <select
            value={filters.standard}
            onChange={(event) => setFilter('standard', event.target.value)}
            className="rounded-md border border-line bg-raised px-2 py-1 text-xs text-ink"
          >
            <option value="all">{t('nav.all')}</option>
            {standards.map((standard) => (
              <option key={standard} value={standard}>
                {standard}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {groups.map((group) => (
          <section key={group.engine} className="mb-3">
            <h3 className="flex items-baseline justify-between px-2 py-1.5 text-[0.6875rem] uppercase tracking-wide text-ink-faint">
              <span>{group.title}</span>
              <span className="mono-value">{group.items.length}</span>
            </h3>
            <ul className="flex flex-col">
              {group.items.map((experiment) => {
                const active = experiment.id === activeId
                return (
                  <li key={experiment.id}>
                    <button
                      type="button"
                      aria-current={active ? 'true' : undefined}
                      onClick={() => setActiveExperiment(experiment.id)}
                      className={`w-full rounded-lg px-2.5 py-2 text-left transition-colors ${
                        active ? 'bg-raised text-ink' : 'text-ink-soft hover:bg-raised/60 hover:text-ink'
                      }`}
                    >
                      <span className="block text-[0.8125rem] font-medium leading-snug">{experiment.title}</span>
                      <span className="mt-0.5 block text-[0.6875rem] leading-snug text-ink-faint">
                        {experiment.summary}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
        {groups.length === 0 ? (
          <p className="px-3 py-6 text-center text-xs text-ink-faint">{t('nav.empty')}</p>
        ) : null}
      </div>
    </nav>
  )
}