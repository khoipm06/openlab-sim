/**
 * Curriculum standards, loaded from content/curriculum/*.json. Adding a country
 * is one data file plus one import here — no code changes.
 */
import auAcara from '../../content/curriculum/au-acara.json'
import cbse from '../../content/curriculum/in-cbse.json'
import cnCurriculum from '../../content/curriculum/cn-curriculum.json'
import jpMext from '../../content/curriculum/jp-mext.json'
import ukGcse from '../../content/curriculum/uk-gcse.json'
import ukAlevel from '../../content/curriculum/uk-alevel.json'
import usAp from '../../content/curriculum/us-ap.json'
import usNgss from '../../content/curriculum/us-ngss.json'
import vnGdpt from '../../content/curriculum/vn-gdpt.json'
import ibDp from '../../content/curriculum/ib-dp.json'
import ibMyp from '../../content/curriculum/ib-myp.json'
import type { CurriculumRef } from '../sims/types'

export interface CurriculumEntry {
  code: string
  title: string
  gradeBand: string
  subject: string
  topic: string
  source: string
}

export interface CurriculumStandard {
  standard: string
  standardTitle: string
  entries: CurriculumEntry[]
}

const standards: CurriculumStandard[] = [
  usNgss,
  usAp,
  ukGcse,
  ukAlevel,
  vnGdpt,
  ibMyp,
  ibDp,
  cbse,
  cnCurriculum,
  jpMext,
  auAcara,
] as CurriculumStandard[]

const byId = new Map(standards.map((standard) => [standard.standard, standard]))

export function allStandards(): CurriculumStandard[] {
  return standards
}

export function standardTitle(id: string): string | undefined {
  return byId.get(id)?.standardTitle
}

/** Entries matching a manifest reference; falls back to the topic match. */
export function entriesFor(ref: CurriculumRef): CurriculumEntry[] {
  const standard = byId.get(ref.standard)
  if (!standard) return []
  const byTopic = standard.entries.filter((entry) => entry.topic === ref.topic)
  const pool = byTopic.length > 0 ? byTopic : standard.entries
  if (ref.code) {
    const exact = pool.filter((entry) => entry.code === ref.code)
    if (exact.length > 0) return exact
  }
  return pool.slice(0, 1)
}

/** Standard ids covering a topic, for the library filter. */
export function standardsForTopic(topic: string): string[] {
  return standards
    .filter((standard) => standard.entries.some((entry) => entry.topic === topic))
    .map((standard) => standard.standard)
}