import { SimInstance } from '../types'
import { makeRng } from '../shared/rng'

export interface DebrisBody {
  id: number
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  /** Linear size of the cuboid. */
  size: number
  /** Set by the physics engine each step; readouts and trails consume it. */
  live: boolean
}

export interface ChaosParams {
  [key: string]: number
  attractorMass: number
  gravity: number
  debrisCount: number
  debrisSize: number
  restitution: number
  spawnRadius: number
  spawnSpeed: number
  timeScale: number
}

export const CHAOS_DEFAULTS: ChaosParams = {
  attractorMass: 60,
  gravity: 1,
  debrisCount: 24,
  debrisSize: 1.6,
  restitution: 0.6,
  spawnRadius: 38,
  spawnSpeed: 8,
  timeScale: 1,
}

const G = 40

export class ChaosSim extends SimInstance<ChaosParams> {
  /** Spawn state of the debris; the physics engine (view) writes back live state. */
  debris: DebrisBody[] = []
  /** Positions written back by the physics engine, oldest-first, for trails. */
  positions: Array<[number, number, number]> = []

  constructor() {
    super()
    this.params = { ...CHAOS_DEFAULTS }
    this.reset(11)
  }

  reset(seed = 11) {
    this.seed = seed
    this.generation++
    const rng = makeRng(seed)
    this.debris = []
    const count = Math.round(this.params.debrisCount)
    for (let i = 0; i < count; i++) {
      const angle = rng() * Math.PI * 2
      const elevation = (rng() - 0.35) * 1.1
      const r = this.params.spawnRadius * (0.6 + rng() * 0.8)
      const speed = this.params.spawnSpeed * (0.5 + rng() * 1.1)
      const dirX = Math.cos(angle) * Math.cos(elevation)
      const dirZ = Math.sin(angle) * Math.cos(elevation)
      const dirY = Math.sin(elevation)
      this.debris.push({
        id: i,
        x: r * dirX,
        y: r * dirY * 0.6,
        z: r * dirZ,
        vx: speed * -dirZ,
        vy: speed * dirY * 0.5 + speed * 0.35,
        vz: speed * dirX,
        size: this.params.debrisSize * (0.7 + rng() * 0.6),
        live: false,
      })
    }
    this.time = 0
    this.emit()
  }

  /** Gravitational acceleration of the field at a point — the single source of truth. */
  fieldAccel(x: number, y: number, z: number): [number, number, number] {
    const r2 = x * x + y * y + z * z + 4
    const r = Math.sqrt(r2)
    const strength = (G * this.params.gravity * this.params.attractorMass) / (r2 * r)
    return [-strength * x, -strength * y, -strength * z]
  }

  /** Deterministic ballistic advance used for tests, replays and the no-physics fallback. */
  integrate(dt: number) {
    for (const body of this.debris) {
      const [ax, ay, az] = this.fieldAccel(body.x, body.y, body.z)
      body.vx += ax * dt
      body.vy += ay * dt
      body.vz += az * dt
      body.x += body.vx * dt
      body.y += body.vy * dt
      body.z += body.vz * dt
    }
    this.time += dt
  }

  step(dt: number) {
    this.integrate(dt * this.params.timeScale)
  }

  /** The physics engine hands back live state after each fixed step. */
  syncFromPhysics(
    states: Array<{ x: number; y: number; z: number; vx: number; vy: number; vz: number }>,
    dt?: number,
  ) {
    if (dt) this.time += dt
    for (let i = 0; i < this.debris.length && i < states.length; i++) {
      const target = this.debris[i]
      const source = states[i]
      target.x = source.x
      target.y = source.y
      target.z = source.z
      target.vx = source.vx
      target.vy = source.vy
      target.vz = source.vz
      target.live = true
    }
  }

  structuralKeys(): string[] {
    return ['debrisCount', 'spawnRadius', 'spawnSpeed', 'debrisSize']
  }

  readout(): Record<string, string | number> {
    let totalSpeed = 0
    let closest = Infinity
    let farthest = 0
    for (const body of this.debris) {
      const speed = Math.hypot(body.vx, body.vy, body.vz)
      totalSpeed += speed
      const r = Math.hypot(body.x, body.y, body.z)
      if (r < closest) closest = r
      if (r > farthest) farthest = r
    }
    return {
      debris: this.debris.length,
      time: this.time.toFixed(1),
      avgSpeed: this.debris.length ? (totalSpeed / this.debris.length).toFixed(2) : '0',
      closest: Number.isFinite(closest) ? closest.toFixed(1) : '—',
      farthest: farthest.toFixed(1),
      attractorMass: this.params.attractorMass,
      gravity: this.params.gravity,
    }
  }

  serialize(): Record<string, unknown> {
    return { ...this.params, seed: this.seed }
  }

  override deserialize(state: Record<string, unknown>) {
    for (const key of Object.keys(this.params) as (keyof ChaosParams)[]) {
      const value = state[key]
      if (typeof value === 'number') this.params[key] = value
    }
    this.reset(typeof state.seed === 'number' ? state.seed : 11)
  }

  override describeChange(key: string, value: number): string {
    const labels: Record<keyof ChaosParams, string> = {
      attractorMass: 'Attractor mass',
      gravity: 'Gravity',
      debrisCount: 'Debris count',
      debrisSize: 'Debris size',
      restitution: 'Bounciness',
      spawnRadius: 'Spawn radius',
      spawnSpeed: 'Spawn speed',
      timeScale: 'Time warp',
    }
    return `${labels[key] ?? key} → ${value}`
  }
}