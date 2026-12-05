/** Types shared by every simulation. One folder per sim: manifest · sim · view · controls · tasks. */

export type Subject = 'physics' | 'chemistry' | 'biology' | 'math'

export type GradeBand = 'k8' | '9-10' | '11-12' | 'university'

export interface CurriculumRef {
  /** Directory key of the standard file in content/curriculum. */
  standard: string
  /** Topic slug matched against the curriculum files (e.g. "forces-and-motion"). */
  topic: string
  /** Optional exact code, used when the standard is known to use one. */
  code?: string
}

export interface ControlSpec {
  id: string
  label: string
  unit?: string
  min: number
  max: number
  step: number
  /** In unlimited mode the clamp widens to this range. */
  sandboxMax?: number
  sandboxMin?: number
  kind?: 'number' | 'integer' | 'boolean'
}

export interface TaskSpec {
  id: string
  prompt: string
  /** Evaluated on the live sim instance; true when solved. */
  check: (sim: SimInstance) => boolean
  hint?: string
}

export interface SimManifest {
  id: string
  titleKey: string
  taglineKey: string
  subjects: Subject[]
  gradeBands: GradeBand[]
  curriculum: CurriculumRef[]
  controls: ControlSpec[]
}

/**
 * The simulation core: pure TypeScript, no React, no DOM. A view renders it,
 * controls mutate it, and tests assert it with a fixed timestep.
 */
export abstract class SimInstance<P extends Record<string, number> = Record<string, number>> {
  params!: P
  seed = 1
  time = 0
  /** Bumped whenever the world is rebuilt (respawn), so views can follow. */
  generation = 0
  private listeners = new Set<() => void>()
  private version = 0

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getVersion = () => this.version

  protected emit() {
    this.version++
    for (const listener of this.listeners) listener()
  }

  /** Advance one fixed timestep. Deterministic given the same seed and dt. */
  abstract step(dt: number): void

  abstract reset(seed?: number): void

  /** Live measurement values for the readout panel (sampled at ~10 Hz). */
  readout(): Record<string, string | number> {
    return { time: this.time }
  }

  serialize(): Record<string, unknown> {
    return { ...this.params }
  }

  deserialize(state: Record<string, unknown>) {
    const params: Record<string, number> = {}
    for (const [key, value] of Object.entries(state)) {
      if (typeof value === 'number') params[key] = value
    }
    this.params = params as P
    this.emit()
  }

  /** Human description of a parameter change, used by the experiment log. */
  describeChange(key: string, value: number): string {
    return `${key} = ${value}`
  }

  /**
   * Parameters that rebuild the world rather than tune it: solute counts,
   * body counts, templates. Changing one respawns the state with the same
   * seed, so a slider always produces a visible effect.
   */
  structuralKeys(): string[] {
    return []
  }

  setParam(key: string, value: number) {
    const params = this.params as Record<string, number>
    const previous = params[key]
    params[key] = value
    if (value !== previous && this.structuralKeys().includes(key)) {
      this.reset(this.seed)
      this.generation++
    }
    this.emit()
  }
}

export interface SimViewProps {
  sim: SimInstance
  sandbox: boolean
  running: boolean
}