import { create } from 'zustand'
import type { Subject } from '../sims/types'

export interface LogEntry {
  id: number
  simId: string
  simTitle: string
  message: string
  /** Parameter snapshot at the time of the action. */
  state?: Record<string, number>
  at: number
}

export interface Filters {
  query: string
  subject: Subject | 'all'
  grade: string
  standard: string
}

interface ShellState {
  activeExperimentId: string
  sandbox: boolean
  running: boolean
  filters: Filters
  log: LogEntry[]
  logOpen: boolean

  setActiveExperiment: (id: string) => void
  setSandbox: (on: boolean) => void
  setRunning: (on: boolean) => void
  setFilter: <K extends keyof Filters>(key: K, value: Filters[K]) => void
  resetFilters: () => void
  addLog: (entry: Omit<LogEntry, 'id' | 'at'>) => void
  clearLog: () => void
  toggleLog: () => void
}

let logCounter = 0

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true

export const useShell = create<ShellState>((set) => ({
  activeExperimentId: 'workbench-free-build',
  sandbox: false,
  // Continuous motion never starts on its own for readers who asked for less of it.
  running: !prefersReducedMotion(),
  filters: { query: '', subject: 'all', grade: 'all', standard: 'all' },
  log: [],
  logOpen: false,

  setActiveExperiment: (id) => set({ activeExperimentId: id }),
  setSandbox: (on) => set({ sandbox: on }),
  setRunning: (on) => set({ running: on }),
  setFilter: (key, value) => set((state) => ({ filters: { ...state.filters, [key]: value } })),
  resetFilters: () => set({ filters: { query: '', subject: 'all', grade: 'all', standard: 'all' } }),
  addLog: (entry) =>
    set((state) => ({
      log: [{ ...entry, id: ++logCounter, at: Date.now() }, ...state.log].slice(0, 300),
    })),
  clearLog: () => set({ log: [] }),
  toggleLog: () => set((state) => ({ logOpen: !state.logOpen })),
}))