import { SimInstance } from '../types'
import { makeRng } from '../shared/rng'
import { Trail } from '../shared/trail'

export interface OrbitBody {
  id: number
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  hue: number
  trail: Trail
  isProjectile: boolean
  /** Filled by step(): specific orbital energy, eccentricity. */
  energy: number
  eccentricity: number
}

export interface OrbitsParams {
  [key: string]: number
  centralMass: number
  gravity: number
  bodyCount: number
  launchSpeed: number
  launchAngle: number
  timeScale: number
  trailLength: number
}

export const ORBITS_DEFAULTS: OrbitsParams = {
  centralMass: 1,
  gravity: 1,
  bodyCount: 3,
  launchSpeed: 0.3,
  launchAngle: 40,
  timeScale: 1,
  trailLength: 300,
}

const G = 1
const SOFTENING = 0.4

export class OrbitsSim extends SimInstance<OrbitsParams> {
  bodies: OrbitBody[] = []
  centralMass: number
  launched = false
  private nextId = 1

  constructor() {
    super()
    this.params = { ...ORBITS_DEFAULTS }
    this.centralMass = this.params.centralMass
    this.reset(7)
  }

  reset(seed = 7) {
    this.seed = seed
    const rng = makeRng(seed)
    this.centralMass = this.params.centralMass
    this.bodies = []
    this.nextId = 1
    this.launched = false
    for (let i = 0; i < Math.round(this.params.bodyCount); i++) {
      const r = 10 + i * 9 + rng() * 3
      const angle = rng() * Math.PI * 2
      const inclination = (rng() - 0.5) * 0.5
      const speed = Math.sqrt((G * this.params.gravity * this.centralMass) / r)
      this.bodies.push({
        id: this.nextId++,
        x: r * Math.cos(angle),
        y: 0,
        z: r * Math.sin(angle),
        vx: -speed * Math.sin(angle),
        vy: speed * Math.sin(inclination),
        vz: speed * Math.cos(angle),
        hue: 0.08 + i * 0.05,
        trail: new Trail(Math.round(this.params.trailLength)),
        isProjectile: false,
        energy: 0,
        eccentricity: 0,
      })
    }
    this.time = 0
    this.emit()
  }

  /** Fire a projectile from the launch pad with the current speed and elevation. */
  launch() {
    const speed = this.params.launchSpeed
    const elevation = (this.params.launchAngle * Math.PI) / 180
    const r0 = 12
    const body: OrbitBody = {
      id: this.nextId++,
      x: r0,
      y: 0,
      z: 0,
      vx: 0,
      vy: speed * Math.sin(elevation),
      vz: -speed * Math.cos(elevation),
      hue: 0.55,
      trail: new Trail(Math.round(this.params.trailLength)),
      isProjectile: true,
      energy: 0,
      eccentricity: 0,
    }
    const gm = G * this.params.gravity * this.centralMass
    const launchRadius = Math.hypot(body.x, body.y, body.z)
    const v2 = body.vx * body.vx + body.vy * body.vy + body.vz * body.vz
    body.energy = 0.5 * v2 - gm / launchRadius
    this.bodies.push(body)
    this.launched = true
    this.emit()
    return body
  }

  step(dt: number) {
    const total = dt * this.params.timeScale
    const subCount = Math.max(1, Math.ceil(total / (1 / 120)))
    const sub = total / subCount
    for (let s = 0; s < subCount; s++) this.integrate(sub)
    this.time += total
  }

  private integrate(dt: number) {
    const gm = G * this.params.gravity * this.centralMass
    for (const body of this.bodies) {
      const dx = -body.x
      const dy = -body.y
      const dz = -body.z
      const r2 = dx * dx + dy * dy + dz * dz + SOFTENING
      const r = Math.sqrt(r2)
      const a = gm / (r2 * r)
      // semi-implicit Euler: stable enough for classroom orbits, cheap, deterministic
      body.vx += a * dx * dt
      body.vy += a * dy * dt
      body.vz += a * dz * dt
      body.x += body.vx * dt
      body.y += body.vy * dt
      body.z += body.vz * dt

      const v2 = body.vx * body.vx + body.vy * body.vy + body.vz * body.vz
      body.energy = 0.5 * v2 - gm / r
      // eccentricity from the orbital-element vector (planar motion around the origin)
      const rv = body.x * body.vx + body.y * body.vy + body.z * body.vz
      const ex = ((v2 - gm / r) * body.x - rv * body.vx) / gm
      const ey = ((v2 - gm / r) * body.y - rv * body.vy) / gm
      const ez = ((v2 - gm / r) * body.z - rv * body.vz) / gm
      body.eccentricity = Math.sqrt(ex * ex + ey * ey + ez * ez)

      body.trail.push(body.x, body.y, body.z)
    }
  }

  structuralKeys(): string[] {
    return ['bodyCount', 'trailLength']
  }

  readout(): Record<string, string | number> {
    const probe = this.bodies.find((b) => b.isProjectile) ?? this.bodies[0]
    const out: Record<string, string | number> = {
      bodies: this.bodies.length,
      time: this.time.toFixed(1),
      centralMass: this.centralMass,
    }
    if (probe) {
      const r = Math.hypot(probe.x, probe.y, probe.z)
      const v = Math.hypot(probe.vx, probe.vy, probe.vz)
      out.probeSpeed = v.toFixed(2)
      out.probeDistance = r.toFixed(1)
      out.probeEnergy = probe.energy.toFixed(2)
      out.probeEccentricity = probe.eccentricity.toFixed(3)
    }
    return out
  }

  serialize(): Record<string, unknown> {
    return { ...this.params, seed: this.seed }
  }

  override deserialize(state: Record<string, unknown>) {
    for (const key of Object.keys(this.params) as (keyof OrbitsParams)[]) {
      const value = state[key]
      if (typeof value === 'number') this.params[key] = value
    }
    this.reset(typeof state.seed === 'number' ? state.seed : 7)
  }

  override describeChange(key: string, value: number): string {
    const labels: Record<keyof OrbitsParams, string> = {
      centralMass: 'Central mass',
      gravity: 'Gravity strength',
      bodyCount: 'Body count',
      launchSpeed: 'Launch speed',
      launchAngle: 'Launch angle',
      timeScale: 'Time warp',
      trailLength: 'Trail length',
    }
    return `${labels[key] ?? key} → ${value}`
  }
}