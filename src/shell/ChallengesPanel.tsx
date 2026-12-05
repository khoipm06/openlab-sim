import { useEffect, useState } from 'react'
import { useI18n } from '../i18n'
import type { SimInstance } from '../sims/types'
import type { TaskSpec } from '../sims/types'

interface ChallengesPanelProps {
  sim: SimInstance
  tasks: TaskSpec[]
}

export function ChallengesPanel({ sim, tasks }: ChallengesPanelProps) {
  const { t } = useI18n()
  const [solved, setSolved] = useState<Record<string, boolean>>({})

  // Challenges are evaluated on the 10 Hz tick; announcements happen only when
  // a challenge flips from unsolved to solved.
  const [announcement, setAnnouncement] = useState('')

  useEffect(() => {
    const evaluate = () => {
      const next: Record<string, boolean> = {}
      for (const task of tasks) {
        try {
          next[task.id] = task.check(sim)
        } catch {
          next[task.id] = false
        }
      }
      setSolved((previous) => {
        for (const task of tasks) {
          if (next[task.id] && !previous[task.id]) setAnnouncement(`Solved: ${task.prompt}`)
        }
        return next
      })
    }
    evaluate()
    const id = window.setInterval(evaluate, 100)
    return () => window.clearInterval(id)
  }, [sim, tasks])

  if (tasks.length === 0) return null

  return (
    <section aria-label={t('shell.challenges')} className="flex flex-col gap-2">
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <h2 className="text-[0.6875rem] font-medium uppercase tracking-wide text-ink-faint">{t('tasks.title')}</h2>
      <ul className="flex flex-col gap-2">
        {tasks.map((task) => {
          const done = solved[task.id] === true
          return (
            <li
              key={task.id}
              className={`rounded-md border px-2.5 py-2 ${
                done ? 'border-good/40 bg-good/10' : 'border-line bg-raised/50'
              }`}
            >
              <div className="flex items-start gap-2">
                <span
                  className={`mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full ${done ? 'bg-good' : 'bg-ink-faint'}`}
                  aria-hidden="true"
                />
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs leading-snug text-ink-soft">{task.prompt}</span>
                  <span className={`text-[0.6875rem] ${done ? 'text-good' : 'text-ink-faint'}`}>
                    {done ? t('tasks.solved') : t('tasks.unsolved')}
                  </span>
                  {!done && task.hint ? (
                    <details className="mt-0.5">
                      <summary className="flex min-h-6 cursor-pointer items-center text-[0.6875rem] text-ink-faint hover:text-ink">hint</summary>
                      <p className="mt-1 text-[0.6875rem] leading-relaxed text-ink-faint">{task.hint}</p>
                    </details>
                  ) : null}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
