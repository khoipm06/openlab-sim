import type { ComponentType } from 'react'
import type { SimInstance, SimManifest, TaskSpec } from './types'

/**
 * A simulation is one folder: manifest (static data) · sim (pure core) ·
 * view (stage) · optional extra controls · tasks. Manifests are imported
 * eagerly by the library; everything else loads with the simulation.
 */
export interface SimModule {
  manifest: SimManifest
  createSim: (options: { sandbox: boolean }) => SimInstance
  View: ComponentType<SimViewProps>
  ExtraControls?: ComponentType<SimExtrasProps>
  tasks?: TaskSpec[]
}

export interface SimViewProps {
  sim: SimInstance
  sandbox: boolean
  running: boolean
}

export interface SimExtrasProps {
  sim: SimInstance
  sandbox: boolean
}

export type SimFactory = () => Promise<SimModule>

const factories = new Map<string, SimFactory>()
const summaries: SimSummary[] = []

export interface SimSummary {
  manifest: SimManifest
}

export function registerSim(id: string, factory: SimFactory, manifest: SimManifest) {
  factories.set(id, factory)
  summaries.push({ manifest })
}

export function hasSim(id: string) {
  return factories.has(id)
}

export function simIds(): string[] {
  return [...factories.keys()]
}

export async function loadSim(id: string): Promise<SimModule> {
  const factory = factories.get(id)
  if (!factory) throw new Error(`Unknown simulation: ${id}`)
  return factory()
}

/** Manifests registered through registerSim — the library list. */
export function getSummaries(): SimSummary[] {
  return summaries
}