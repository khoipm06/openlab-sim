import { describe, expect, it } from 'vitest'
import { ChaosSim } from './sim'

describe('chaos simulation core', () => {
  it('pulls debris towards the attractor', () => {
    const sim = new ChaosSim()
    const [ax, ay, az] = sim.fieldAccel(10, 0, 0)
    expect(ax).toBeLessThan(0)
    expect(ay).toBeCloseTo(0, 10)
    expect(az).toBeCloseTo(0, 10)
  })

  it('falls off with distance squared', () => {
    const sim = new ChaosSim()
    const near = Math.hypot(...sim.fieldAccel(100, 0, 0))
    const far = Math.hypot(...sim.fieldAccel(200, 0, 0))
    // with softening the falloff approaches 1/r² for large radii
    expect(near / far).toBeGreaterThan(3.5)
    expect(near / far).toBeLessThan(4.2)
  })

  it('reverses direction when gravity is negative', () => {
    const sim = new ChaosSim()
    sim.params.gravity = -1
    const [ax] = sim.fieldAccel(10, 0, 0)
    expect(ax).toBeGreaterThan(0)
  })

  it('integrates a body towards the centre', () => {
    const sim = new ChaosSim()
    sim.debris = [
      {
        id: 0,
        x: 30,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        size: 1,
        live: true,
      },
    ]
    for (let i = 0; i < 600; i++) sim.integrate(1 / 120)
    expect(Math.abs(sim.debris[0].x)).toBeLessThan(30)
  })

  it('accepts live state from the physics engine', () => {
    const sim = new ChaosSim()
    sim.syncFromPhysics([{ x: 1, y: 2, z: 3, vx: 4, vy: 5, vz: 6 }])
    expect(sim.debris[0].x).toBe(1)
    expect(sim.debris[0].vz).toBe(6)
    expect(sim.debris[0].live).toBe(true)
  })

  it('reports closest approach and spread in the readout', () => {
    const sim = new ChaosSim()
    const readout = sim.readout()
    expect(readout.debris).toBe(sim.debris.length)
    expect(Number(readout.closest)).toBeGreaterThan(0)
  })
})
