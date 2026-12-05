import { SimInstance } from '../types'
import { TEMPLATES, type Atom, type Bond } from './data'

export interface MoleculeParams {
  [key: string]: number
  template: number
  bondScale: number
  showLonePairs: number
  spaceFilling: number
}

export const MOLECULE_DEFAULTS: MoleculeParams = {
  template: 0,
  bondScale: 1,
  showLonePairs: 1,
  spaceFilling: 0,
}

export class MoleculesSim extends SimInstance<MoleculeParams> {
  declare params: MoleculeParams
  atoms: Atom[] = []
  bonds: Bond[] = []
  templateId = TEMPLATES[0].id

  constructor() {
    super()
    this.params = { ...MOLECULE_DEFAULTS }
    this.reset(1)
  }

  reset(seed = 1) {
    this.seed = seed
    this.loadTemplate(Math.round(this.params.template))
    this.time = 0
    this.emit()
  }

  loadTemplate(index: number) {
    const template = TEMPLATES[Math.max(0, Math.min(TEMPLATES.length - 1, index))]
    this.templateId = template.id
    this.atoms = template.atoms.map((atom, index) => ({ ...atom, id: index }))
    this.bonds = template.bonds.map((bond) => ({ ...bond }))
    this.params.template = TEMPLATES.indexOf(template)
    this.emit()
  }

  /** Angle in degrees at `center` between the bonds to `a` and `b`. */
  measureAngle(center: number, a: number, b: number): number {
    const c = this.atoms[center]
    const first = this.atoms[a]
    const second = this.atoms[b]
    if (!c || !first || !second) return Number.NaN
    const v1 = [first.x - c.x, first.y - c.y, first.z - c.z]
    const v2 = [second.x - c.x, second.y - c.y, second.z - c.z]
    const n1 = Math.hypot(v1[0], v1[1], v1[2])
    const n2 = Math.hypot(v2[0], v2[1], v2[2])
    if (n1 === 0 || n2 === 0) return Number.NaN
    const dot = (v1[0] * v2[0] + v1[1] * v2[1] + v1[2] * v2[2]) / (n1 * n2)
    return (Math.acos(Math.max(-1, Math.min(1, dot))) * 180) / Math.PI
  }

  referenceAngles() {
    const template = TEMPLATES.find((entry) => entry.id === this.templateId) ?? TEMPLATES[0]
    return template.referenceAngles.map((reference) => ({
      label: reference.label,
      expected: reference.value,
      measured: this.measureAngle(reference.center, reference.a, reference.b),
    }))
  }

  /** Unlimited mode: over-coordinate the molecule by adding a hydrogen. */
  addHydrogen() {
    const heavy = this.atoms.find((atom) => atom.element !== 'H') ?? this.atoms[0]
    if (!heavy) return
    const id = this.atoms.length
    const spread = 0.9 + Math.random() * 0.4
    this.atoms.push({
      id,
      element: 'H',
      x: heavy.x + spread,
      y: heavy.y + spread * 0.6,
      z: heavy.z - spread * 0.4,
      lonePairs: 0,
    })
    this.bonds.push({ a: heavy.id, b: id, order: 1 })
    this.emit()
  }

  /** Unlimited mode: break every bond and leave the atoms floating. */
  stripBonds() {
    this.bonds = []
    this.emit()
  }

  /** Unlimited mode: scatter atoms without changing the graph. */
  scramble() {
    for (const atom of this.atoms) {
      atom.x += (Math.random() - 0.5) * 1.6
      atom.y += (Math.random() - 0.5) * 1.6
      atom.z += (Math.random() - 0.5) * 1.6
    }
    this.emit()
  }

  step(dt: number) {
    this.time += dt
  }

  structuralKeys(): string[] {
    return ['template']
  }

  readout(): Record<string, string | number> {
    const template = TEMPLATES.find((entry) => entry.id === this.templateId) ?? TEMPLATES[0]
    const angles = this.referenceAngles()
    const primary = angles[0]
    return {
      molecule: template.name,
      formula: template.formula,
      atoms: this.atoms.length,
      bonds: this.bonds.length,
      angle: primary ? `${primary.measured.toFixed(1)}°` : '—',
      expected: primary ? `${primary.expected.toFixed(1)}°` : '—',
      lonePairs: this.atoms.reduce((sum, atom) => sum + atom.lonePairs, 0),
    }
  }

  serialize(): Record<string, unknown> {
    return { ...this.params }
  }

  override deserialize(state: Record<string, unknown>) {
    for (const key of Object.keys(this.params) as (keyof MoleculeParams)[]) {
      const value = state[key]
      if (typeof value === 'number') this.params[key] = value
    }
    this.loadTemplate(Math.round(this.params.template))
  }

  override describeChange(key: string, value: number): string {
    const labels: Record<string, string> = {
      template: 'Molecule',
      bondScale: 'Bond length scale',
      showLonePairs: 'Lone pairs',
      spaceFilling: 'Space-filling mode',
    }
    return `${labels[key] ?? key} → ${value}`
  }
}
