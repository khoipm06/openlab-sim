import { describe, expect, it } from 'vitest'
import { TEMPLATES } from './data'
import { MoleculesSim } from './sim'

describe('molecules simulation core', () => {
  it('measures the water bond angle near 104.5 degrees', () => {
    const sim = new MoleculesSim()
    sim.loadTemplate(0)
    expect(sim.measureAngle(0, 1, 2)).toBeCloseTo(104.5, 1)
  })

  it('measures ammonia near 107 degrees', () => {
    const sim = new MoleculesSim()
    sim.loadTemplate(1)
    expect(sim.measureAngle(0, 1, 2)).toBeCloseTo(107, 1)
  })

  it('measures methane at the tetrahedral angle', () => {
    const sim = new MoleculesSim()
    sim.loadTemplate(2)
    expect(sim.measureAngle(0, 1, 2)).toBeCloseTo(109.5, 1)
  })

  it('keeps carbon dioxide linear', () => {
    const sim = new MoleculesSim()
    sim.loadTemplate(3)
    expect(sim.measureAngle(0, 1, 2)).toBeCloseTo(180, 0)
  })

  it('lays benzene out as a regular hexagon', () => {
    const sim = new MoleculesSim()
    sim.loadTemplate(4)
    expect(sim.measureAngle(0, 1, 5)).toBeCloseTo(120, 0)
  })

  it('matches template reference angles', () => {
    const sim = new MoleculesSim()
    for (const [index, template] of TEMPLATES.entries()) {
      sim.loadTemplate(index)
      for (const reference of sim.referenceAngles()) {
        expect(Math.abs(reference.measured - reference.expected)).toBeLessThan(1.5)
        void template
      }
    }
  })

  it('strips every bond in unlimited mode', () => {
    const sim = new MoleculesSim()
    sim.stripBonds()
    expect(sim.bonds).toHaveLength(0)
    expect(sim.atoms.length).toBeGreaterThan(0)
  })

  it('over-coordinates carbon when a hydrogen is added', () => {
    const sim = new MoleculesSim()
    sim.loadTemplate(2)
    const before = sim.atoms.length
    sim.addHydrogen()
    expect(sim.atoms.length).toBe(before + 1)
    expect(sim.bonds.length).toBe(5)
  })

  it('keeps template selection in bounds', () => {
    const sim = new MoleculesSim()
    sim.loadTemplate(999)
    expect(sim.templateId).toBe(TEMPLATES[TEMPLATES.length - 1].id)
    sim.loadTemplate(-5)
    expect(sim.templateId).toBe(TEMPLATES[0].id)
  })
})