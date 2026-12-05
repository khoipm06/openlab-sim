/**
 * Curriculum standards, loaded from content/curriculum/*.json. The data stays in
 * the repo because the library filters by standard; no standard citation or
 * source link is rendered in the product.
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
import { EXPERIMENTS } from './experiments'

const standardIds = [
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
] as { standard: string }[]

/** Standard ids present in the catalog, for the library filter. */
export function catalogStandards(): string[] {
  const known = new Set(standardIds.map((entry) => entry.standard))
  const seen = new Set<string>()
  for (const experiment of EXPERIMENTS) {
    for (const ref of experiment.curriculum) {
      if (known.has(ref.standard)) seen.add(ref.standard)
    }
  }
  return [...seen]
}