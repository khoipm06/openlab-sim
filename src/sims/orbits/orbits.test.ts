import { describe, expect, it } from 'vitest'
import { OrbitsSim } from './sim'

describe('orbits simulation core', () => {
  it('creates the requested number of orbiting bodies', () => {
    const sim = new OrbitsSim()
    sim.params.bodyCount = 4
    sim.reset(5)
    expect(sim.bodies).toHaveLength(4)
  })

  it('is deterministic for a given seed', () => {
    const first = new OrbitsSim()
    const second = new OrbitsSim()
    first.reset(42)
    second.reset(42)
    for (let i = 0; i < 600; i++) {
      first.step(1 / 120)
      second.step(1 / 120)
    }
    expect(first.bodies[0].x).toBeCloseTo(second.bodies[0].x, 10)
    expect(first.bodies[0].z).toBeCloseTo(second.bodies[0].z, 10)
  })

  it('gives a launched probe negative orbital energy below escape speed', () => {
    const sim = new OrbitsSim()
    sim.params.launchSpeed = 0.2
    sim.params.gravity = 1
    sim.params.centralMass = 1
    const probe = sim.launch()
    expect(probe.isProjectile).toBe(true)
    expect(probe.energy).toBeLessThan(0)
  })

  it('gives a launched probe positive orbital energy above escape speed', () => {
    const sim = new OrbitsSim()
    sim.params.launchSpeed = 5
    const probe = sim.launch()
    expect(probe.energy).toBeGreaterThan(0)
  })

  it('binds a probe launched at the circular speed', () => {
    const sim = new OrbitsSim()
    sim.params.launchSpeed = 0.29
    const probe = sim.launch()
    // circular speed at the launch radius keeps eccentricity near zero
    expect(probe.eccentricity).toBeLessThan(0.2)
  })

  it('moves bodies along their orbit over time', () => {
    const sim = new OrbitsSim()
    const start = { x: sim.bodies[0].x, z: sim.bodies[0].z }
    for (let i = 0; i < 1200; i++) sim.step(1 / 120)
    const moved = Math.hypot(sim.bodies[0].x - start.x, sim.bodies[0].z - start.z)
    expect(moved).toBeGreaterThan(1)
  })

  it('keeps a trail of recorded positions', () => {
    const sim = new OrbitsSim()
    for (let i = 0; i < 100; i++) sim.step(1 / 120)
    expect(sim.bodies[0].trail.length).toBeGreaterThan(50)
  })
})
