import { SimInstance } from '../types'

export type BlockKind = 'ball' | 'box' | 'ramp' | 'charge' | 'anchor'
export interface Block { id: string; kind: BlockKind; props: Record<string, number> }
export interface WorkbenchParams {
  [key: string]: number
  gx: number
  gy: number
  gz: number
  drag: number
  timeScale: number
}

export const WORKBENCH_DEFAULTS: WorkbenchParams = { gx: 0, gy: -9.8, gz: 0, drag: 0.05, timeScale: 1 }
export const BLOCK_DEFAULTS: Record<BlockKind, Record<string, number>> = {
  ball: { radius: 0.6, mass: 1, restitution: 0.6, x: 0, y: 3, z: 0, vx: 0, vy: 0, vz: 0 },
  box: { sx: 1.4, sy: 1.4, sz: 1.4, mass: 1, restitution: 0.2, x: 0, y: 3, z: 0, vx: 0, vy: 0, vz: 0 },
  ramp: { length: 10, angle: 20, x: 0, z: 0, friction: 0.6 },
  charge: { radius: 0.7, mass: 1, charge: 1, x: 0, y: 3, z: 0 },
  anchor: { x: 0, y: 0.5, z: 0 },
}
export interface PhysicsState { id: string; x: number; y: number; z: number; vx: number; vy: number; vz: number }

/** Scene core: property writes bump sceneVersion, physics read-back does not. */
export class WorkbenchSim extends SimInstance<WorkbenchParams> {
  blocks: Block[] = []
  sceneVersion = 0
  private nextId = 1
  private velocities = new Map<string, [number, number, number]>()
  private emitCounter = 0

  constructor() {
    super()
    this.params = { ...WORKBENCH_DEFAULTS }
    this.reset(1)
  }

  reset(seed = 1) {
    this.seed = seed
    this.blocks = []
    this.velocities.clear()
    this.time = 0
    this.sceneVersion++
    this.generation++
    this.emit()
  }

  place(kind: BlockKind, x: number, z: number): string {
    const props: Record<string, number> = { ...BLOCK_DEFAULTS[kind], x, z }
    if (kind === 'ball' || kind === 'charge') props.y = props.radius + 0.05
    if (kind === 'box') props.y = props.sy / 2 + 0.05
    const id = `block-${this.nextId++}`
    this.blocks.push({ id, kind, props })
    this.sceneVersion++
    this.emit()
    return id
  }

  update(id: string, key: string, value: number) {
    const block = this.blocks.find((candidate) => candidate.id === id)
    if (!block || !Number.isFinite(value)) return
    block.props[key] = value
    this.sceneVersion++
    this.emit()
  }

  remove(id: string) {
    const next = this.blocks.filter((block) => block.id !== id)
    if (next.length === this.blocks.length) return
    this.blocks = next
    this.sceneVersion++
    this.emit()
  }

  clear() {
    this.blocks = []
    this.velocities.clear()
    this.sceneVersion++
    this.emit()
  }

  /** Live state handed back by the Rapier world; not a scene edit. */
  syncFromPhysics(states: PhysicsState[], dt?: number) {
    for (const state of states) {
      const block = this.blocks.find((candidate) => candidate.id === state.id)
      if (!block) continue
      for (const key of ['x', 'y', 'z'] as const) if (key in block.props) block.props[key] = state[key]
      if (block.props.vx !== undefined) {
        block.props.vx = state.vx
        block.props.vy = state.vy
        block.props.vz = state.vz
      }
      this.velocities.set(block.id, [state.vx, state.vy, state.vz])
    }
    if (dt) this.time += dt
    // Re-render the editor at ~10 Hz without touching sceneVersion (no rebuild).
    if (++this.emitCounter % 12 === 0) this.emit()
  }

  velocityOf(block: Block): [number, number, number] {
    return this.velocities.get(block.id) ?? [block.props.vx ?? 0, block.props.vy ?? 0, block.props.vz ?? 0]
  }

  step(dt: number) {
    this.time += dt
  }

  readout(): Record<string, string | number> {
    let kinetic = 0
    let settled = 0
    const format = (value: number) => (!Number.isFinite(value) ? String(value) : Math.abs(value) >= 1e5 || Math.abs(value) < 1e-4 ? value.toExponential(2) : value.toFixed(3))
    for (const block of this.blocks) {
      if (block.kind === 'ramp' || block.kind === 'anchor') continue
      const [vx, vy, vz] = this.velocityOf(block)
      const speed = Math.hypot(vx, vy, vz)
      kinetic += 0.5 * (block.props.mass ?? 1) * speed * speed
      if (speed < 0.08) settled++
    }
    return {
      blocks: this.blocks.length,
      kineticEnergy: format(kinetic),
      settled,
      time: this.time.toFixed(2),
      scene: JSON.stringify(this.blocks),
    }
  }

  structuralKeys(): string[] {
    return []
  }

  serialize(): Record<string, unknown> {
    return {
      ...this.params,
      seed: this.seed,
      blocks: this.blocks.map((block) => ({ ...block, props: { ...block.props } })),
    }
  }

  override deserialize(state: Record<string, unknown>) {
    for (const key of Object.keys(this.params)) {
      const value = state[key]
      if (typeof value === 'number' && Number.isFinite(value)) this.params[key] = value
    }
    const rawBlocks = Array.isArray(state.blocks) ? state.blocks : []
    this.blocks = rawBlocks.flatMap((raw) => {
      if (!raw || typeof raw !== 'object') return []
      const source = raw as Record<string, unknown>
      const kind = source.kind
      if (typeof kind !== 'string' || !(kind in BLOCK_DEFAULTS)) return []
      const blockKind = kind as BlockKind
      const rawProps = source.props && typeof source.props === 'object' ? (source.props as Record<string, unknown>) : {}
      const props: Record<string, number> = { ...BLOCK_DEFAULTS[blockKind] }
      for (const [key, value] of Object.entries(rawProps)) {
        if (typeof value === 'number' && Number.isFinite(value)) props[key] = value
      }
      return [{ id: typeof source.id === 'string' ? source.id : `block-${this.blocks.length + 1}`, kind: blockKind, props }]
    })
    this.velocities.clear()
    this.time = 0
    this.nextId = this.blocks.reduce((max, block) => Math.max(max, Number(block.id.replace('block-', '')) || 0), 0) + 1
    this.sceneVersion++
    this.emit()
  }

  override describeChange(key: string, value: number): string {
    const labels: Record<string, string> = { gx: 'Gravity X', gy: 'Gravity Y', gz: 'Gravity Z', drag: 'Drag', timeScale: 'Time scale' }
    return `${labels[key] ?? key} → ${value}`
  }
}
