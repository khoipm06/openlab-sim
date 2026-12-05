import { describe, expect, it } from 'vitest'
import { derivative, findRoots, makeCurve, FunctionsSim } from './sim'

describe('functions simulation core', () => {
  it('finds the roots of a parabola', () => {
    const roots = findRoots(makeCurve(0, 1, 0, 0, 0), -5, 5)
    expect(roots).toHaveLength(1)
    expect(roots[0]).toBeCloseTo(0, 3)
  })

  it('finds both roots of a shifted parabola', () => {
    const roots = findRoots(makeCurve(0, 1, 0, 2, -4), -5, 5)
    expect(roots).toHaveLength(2)
    expect(roots[0]).toBeCloseTo(0, 3)
    expect(roots[1]).toBeCloseTo(4, 3)
  })

  it('differentiates a parabola at its vertex', () => {
    const curve = makeCurve(0, 0.5, 1.3, 2, -4)
    expect(derivative(curve, 2)).toBeCloseTo(1.3, 3)
  })

  it('differentiates a sine curve', () => {
    const curve = makeCurve(2, 3, 1, 0, 0)
    // d/dx 3 sin x = 3 cos x, zero at π/2
    expect(derivative(curve, Math.PI / 2)).toBeCloseTo(0, 2)
  })

  it('applies vertical and horizontal shifts', () => {
    const shifted = makeCurve(0, 1, 0, 3, 2)
    expect(shifted(3)).toBeCloseTo(2, 6)
    const original = makeCurve(0, 1, 0, 0, 0)
    expect(shifted(3)).toBeCloseTo(original(0) + 2, 6)
  })

  it('reports the probe value and slope in the readout', () => {
    const sim = new FunctionsSim()
    sim.params.probeX = 4
    const readout = sim.readout()
    expect(readout.probeX).toBe('4.00')
    expect(readout.slope).toBeDefined()
  })
})