import { SimInstance } from '../types'
import { makeRng } from '../shared/rng'

export const MAX_PARTICLES = 9000

export type ParticleKind = 0 | 1 // 0 solvent, 1 solute

export interface OsmosisParams {
  [key: string]: number
  soluteLeft: number
  soluteRight: number
  poreSize: number
  temperature: number
  poreCount: number
  timeScale: number
  reverseFlow: number
}

export const OSMOSIS_DEFAULTS: OsmosisParams = {
  soluteLeft: 120,
  soluteRight: 20,
  poreSize: 1.6,
  temperature: 295,
  poreCount: 4,
  timeScale: 1,
  reverseFlow: 0,
}

const COMPARTMENT_X = 14
const COMPARTMENT_Y = 10
const SOLVENT_PER_SOLUTE = 4

export class OsmosisSim extends SimInstance<OsmosisParams> {

  x = new Float32Array(MAX_PARTICLES)
  y = new Float32Array(MAX_PARTICLES)
  vx = new Float32Array(MAX_PARTICLES)
  vy = new Float32Array(MAX_PARTICLES)
  kind = new Uint8Array(MAX_PARTICLES)
  count = 0
  private rng = makeRng(3)

  constructor() {
    super()
    this.params = { ...OSMOSIS_DEFAULTS }
    this.reset(3)
  }

  reset(seed = 3) {
    this.seed = seed
    const rng = makeRng(seed)
    this.rng = rng
    this.count = 0
    const leftCount = Math.round(this.params.soluteLeft)
    const rightCount = Math.round(this.params.soluteRight)
    const solute = leftCount + rightCount
    const solventTotal = Math.min(MAX_PARTICLES - solute, solute * SOLVENT_PER_SOLUTE)

    const spawn = (n: number, kind: ParticleKind, side: -1 | 1) => {
      for (let i = 0; i < n && this.count < MAX_PARTICLES; i++) {
        const index = this.count++
        this.x[index] = side * (0.4 + rng() * (COMPARTMENT_X - 0.6))
        this.y[index] = (rng() - 0.5) * COMPARTMENT_Y
        this.vx[index] = 0
        this.vy[index] = 0
        this.kind[index] = kind
      }
    }

    spawn(leftCount, 1, -1)
    spawn(rightCount, 1, 1)
    // equal solvent on both sides: the concentration gradient comes from the solute
    spawn(Math.round(solventTotal / 2), 0, -1)
    spawn(solventTotal - Math.round(solventTotal / 2), 0, 1)
    this.time = 0
    this.emit()
  }

  step(dt: number) {
    const scaled = dt * this.params.timeScale
    // Brownian scale from temperature: faster jitter at higher temperature
    const jitter = Math.sqrt(this.params.temperature / 295) * 6
    const soluteRadius = 0.32
    const pores = Math.max(0, Math.round(this.params.poreCount))
    const canCrossSolute = soluteRadius <= this.params.poreSize

    for (let i = 0; i < this.count; i++) {
      this.vx[i] += (this.rng() - 0.5) * jitter
      this.vy[i] += (this.rng() - 0.5) * jitter
      // drag: keeps the motion bounded and stable at any temperature
      this.vx[i] *= 0.92
      this.vy[i] *= 0.92

      const nx = this.x[i] + this.vx[i] * scaled
      const ny = this.y[i] + this.vy[i] * scaled

      const wasLeft = this.x[i] < 0
      const willBeLeft = nx < 0
      let finalX = nx

      if (wasLeft !== willBeLeft) {
        // crossing the membrane: allowed only through an open pore, size permitting
        const poreOpen = pores === 0 ? true : pores > 0
        const atPore = pores === 0 ? true : Math.abs(ny) <= COMPARTMENT_Y * pores * 0.11
        const allows = (kind: ParticleKind) => (kind === 0 ? poreOpen : poreOpen && atPore && canCrossSolute)
        if (!allows(this.kind[i] as ParticleKind)) {
          finalX = wasLeft ? Math.min(nx, -0.12) : Math.max(nx, 0.12)
          this.vx[i] = wasLeft ? -Math.abs(this.vx[i]) : Math.abs(this.vx[i])
        }
      }

      // chamber walls
      let finalY = ny
      if (finalY > COMPARTMENT_Y / 2) {
        finalY = COMPARTMENT_Y / 2
        this.vy[i] = -Math.abs(this.vy[i])
      } else if (finalY < -COMPARTMENT_Y / 2) {
        finalY = -COMPARTMENT_Y / 2
        this.vy[i] = Math.abs(this.vy[i])
      }
      if (finalX > COMPARTMENT_X) {
        finalX = COMPARTMENT_X
        this.vx[i] = -Math.abs(this.vx[i])
      } else if (finalX < -COMPARTMENT_X) {
        finalX = -COMPARTMENT_X
        this.vx[i] = Math.abs(this.vx[i])
      }

      this.x[i] = finalX
      this.y[i] = finalY
    }

    this.time += scaled
    this.applyOsmoticDrift()
  }

  /** Osmosis: solvent is pulled toward the concentrated side (or away from it in unlimited mode). */
  private applyOsmoticDrift() {
    const left = this.concentration('left')
    const right = this.concentration('right')
    if (!(left > 0) && !(right > 0)) return
    const gradient = right - left
    if (gradient === 0) return
    // water moves towards the concentrated side
    const towards = gradient > 0 ? 1 : -1
    const flowDir = this.params.reverseFlow ? -towards : towards
    const strength = 0.00035 * Math.min(Math.abs(gradient), 2000)
    for (let i = 0; i < this.count; i++) {
      if (this.kind[i] !== 0) continue
      this.vx[i] = Math.max(-3, Math.min(3, this.vx[i] + flowDir * strength))
    }
  }

  /** Solute molecules per unit volume on one side. */
  concentration(side: 'left' | 'right'): number {
    let solute = 0
    let volume = 0
    for (let i = 0; i < this.count; i++) {
      const isLeft = this.x[i] < 0
      if (side === 'left' ? !isLeft : isLeft) continue
      volume += 1
      if (this.kind[i] === 1) solute++
    }
    if (volume === 0) return 0
    return (solute / volume) * 100
  }

  countSide(side: 'left' | 'right') {
    let n = 0
    for (let i = 0; i < this.count; i++) {
      const isLeft = this.x[i] < 0
      if (side === 'left' ? isLeft : !isLeft) n++
    }
    return n
  }

  structuralKeys(): string[] {
    return ['soluteLeft', 'soluteRight']
  }

  readout(): Record<string, string | number> {
    const left = this.concentration('left')
    const right = this.concentration('right')
    return {
      particles: this.count,
      time: this.time.toFixed(1),
      leftConcentration: left.toFixed(1),
      rightConcentration: right.toFixed(1),
      leftParticles: this.countSide('left'),
      rightParticles: this.countSide('right'),
      equilibrium: Math.abs(left - right) < 0.5 ? 'yes' : 'no',
    }
  }

  serialize(): Record<string, unknown> {
    return { ...this.params, seed: this.seed }
  }

  override deserialize(state: Record<string, unknown>) {
    for (const key of Object.keys(this.params) as (keyof OsmosisParams)[]) {
      const value = state[key]
      if (typeof value === 'number') this.params[key] = value
    }
    this.reset(typeof state.seed === 'number' ? state.seed : 3)
  }

  override describeChange(key: string, value: number): string {
    const labels: Record<keyof OsmosisParams, string> = {
      soluteLeft: 'Solute (left)',
      soluteRight: 'Solute (right)',
      poreSize: 'Pore size',
      temperature: 'Temperature',
      poreCount: 'Open pores',
      timeScale: 'Time warp',
      reverseFlow: 'Reverse osmosis',
    }
    return `${labels[key] ?? key} → ${value}`
  }
}