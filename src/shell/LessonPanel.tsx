import { useI18n } from '../i18n'
import type { Experiment } from '../content/experiments'

export function LessonPanel({ experiment }: { experiment: Experiment }) {
  const { t } = useI18n()
  const { lesson } = experiment

  return (
    <section aria-label="Lesson" className="flex flex-col gap-3">
      <h2 className="text-[0.6875rem] font-medium uppercase tracking-wide text-ink-faint">Lesson</h2>

      <div className="rounded-lg border border-line bg-raised/60 p-3">
        <p className="text-xs font-medium uppercase tracking-wide text-accent">Objective</p>
        <p className="mt-1 text-[0.8125rem] leading-relaxed text-ink">{lesson.objective}</p>
      </div>

      <div className="flex flex-col gap-1.5">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-faint">Theory</p>
        <p className="text-[0.8125rem] leading-relaxed text-ink-soft">{lesson.theory}</p>
      </div>

      <div className="flex flex-col gap-1.5">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-faint">Procedure</p>
        <ol className="flex flex-col gap-1.5">
          {lesson.steps.map((step, index) => (
            <li key={index} className="flex gap-2 text-[0.8125rem] leading-relaxed text-ink-soft">
              <span className="mono-value shrink-0 text-ink-faint">{index + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="flex flex-col gap-1.5">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-faint">Questions</p>
        <ul className="flex flex-col gap-1.5">
          {lesson.questions.map((question, index) => (
            <li key={index} className="text-[0.8125rem] leading-relaxed text-ink-soft">
              {question}
            </li>
          ))}
        </ul>
      </div>

      <p className="text-[0.6875rem] leading-relaxed text-ink-faint">
        {t('shell.sandbox.hint')}
      </p>
    </section>
  )
}