import { describe, expect, it } from 'vitest'
import { CircuitsSim } from './sim'

const step = (sim: CircuitsSim, seconds: number) => {
  for (let i = 0; i < Math.round(seconds * 120); i++) sim.step(1 / 120)
}

describe('circuits simulation core', () => {
  it('rises towards V/(r0+R1) with the main switch closed', () => {
    const sim = new CircuitsSim()
    sim.params.s1 = 1
    sim.params.s2 = 0
    step(sim, 20)
    const target = sim.params.voltage / (sim.params.rs + sim.params.r1)
    expect(sim.iL).toBeCloseTo(target, 1)
  })

  it('reaches about 63% of the final current after one time constant', () => {
    const sim = new CircuitsSim()
    sim.params.l = 0.5
    sim.params.rs = 0
    sim.params.r1 = 5 // tau = L/R = 0.1 s
    sim.params.s1 = 1
    step(sim, 0.1)
    const target = sim.params.voltage / sim.params.r1
    expect(sim.iL / target).toBeGreaterThan(0.6)
    expect(sim.iL / target).toBeLessThan(0.66)
  })

  it('decays through the discharge resistor when the source disconnects', () => {
    const sim = new CircuitsSim()
    sim.params.s1 = 1
    sim.params.s2 = 0
    step(sim, 10)
    const peak = sim.iL
    sim.params.s1 = 0
    sim.params.s2 = 1
    step(sim, 10)
    expect(Math.abs(sim.iL)).toBeLessThan(Math.abs(peak) * 0.05)
  })

  it('forces the current to zero when an inductive loop opens with no discharge path', () => {
    const sim = new CircuitsSim()
    sim.params.s1 = 1
    step(sim, 10)
    expect(sim.iL).toBeGreaterThan(0)
    sim.params.s1 = 0
    sim.params.s2 = 0
    step(sim, 0.1)
    expect(sim.iL).toBe(0)
  })

  it('flags negative loop resistance as unstable', () => {
    const sim = new CircuitsSim()
    sim.params.s1 = 1
    sim.params.r1 = -4
    sim.params.rs = 0
    step(sim, 0.5)
    expect(sim.unstable).toBe(true)
  })

  it('reports the stored magnetic energy', () => {
    const sim = new CircuitsSim()
    sim.params.s1 = 1
    step(sim, 20)
    const target = sim.params.voltage / (sim.params.rs + sim.params.r1)
    const readout = sim.readout()
    const energy = Number(readout.energyL)
    expect(energy).toBeCloseTo(0.5 * sim.params.l * target * target, 1)
  })
})