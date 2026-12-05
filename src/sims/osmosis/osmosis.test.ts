import { describe, expect, it } from 'vitest'
import { OsmosisSim } from './sim'

const step = (sim: OsmosisSim, seconds: number) => {
  for (let i = 0; i < Math.round(seconds * 120); i++) sim.step(1 / 120)
}

describe('osmosis simulation core', () => {
  it('starts with a concentration gradient between the chambers', () => {
    const sim = new OsmosisSim()
    sim.params.soluteLeft = 200
    sim.params.soluteRight = 20
    sim.reset(1)
    expect(sim.concentration('left')).toBeGreaterThan(sim.concentration('right'))
  })

  it('spreads solute towards equilibrium when the membrane lets it through', () => {
    const sim = new OsmosisSim()
    sim.params.soluteLeft = 200
    sim.params.soluteRight = 20
    sim.params.poreSize = 2
    sim.reset(1)
    const before = sim.concentration('left')
    step(sim, 20)
    expect(sim.concentration('left')).toBeLessThan(before)
  })

  it('keeps the right side dilute when pores are too small for the solute', () => {
    const sim = new OsmosisSim()
    sim.params.soluteLeft = 200
    sim.params.soluteRight = 20
    sim.params.poreSize = 0.2
    sim.reset(1)
    const before = sim.concentration('right')
    step(sim, 15)
    expect(sim.concentration('right')).toBeLessThan(before + 5)
  })

  it('is deterministic for a given seed', () => {
    const first = new OsmosisSim()
    const second = new OsmosisSim()
    first.reset(9)
    second.reset(9)
    step(first, 5)
    step(second, 5)
    expect(first.x[0]).toBe(second.x[0])
    expect(first.y[100]).toBe(second.y[100])
  })

  it('moves faster at higher temperature', () => {
    const cold = new OsmosisSim()
    cold.params.temperature = 220
    cold.reset(1)
    const hot = new OsmosisSim()
    hot.params.temperature = 400
    hot.reset(1)
    step(cold, 2)
    step(hot, 2)
    const spread = (sim: OsmosisSim) => {
      let sum = 0
      for (let i = 0; i < sim.count; i++) sum += Math.hypot(sim.vx[i], sim.vy[i])
      return sum
    }
    expect(spread(hot)).toBeGreaterThan(spread(cold))
  })
})