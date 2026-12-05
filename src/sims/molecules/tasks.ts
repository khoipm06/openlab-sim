import type { TaskSpec } from '../types'
import { MoleculesSim } from './sim'

export const tasks: TaskSpec[] = [
    {
      id: 'ammonia-angle',
      prompt: 'Select ammonia and confirm the H–N–H angle lands near 107°, not 90° or 120°.',
      hint: 'Ammonia has one lone pair on nitrogen, which squeezes the bond angle below tetrahedral.',
      check: (sim) => {
        const m = sim as MoleculesSim
        if (m.templateId !== 'ammonia') return false
        const angle = m.measureAngle(0, 1, 2)
        return Math.abs(angle - 107) < 1.5
      },
    },
    {
      id: 'linear-co2',
      prompt: 'Carbon dioxide should be perfectly linear. Load it and check the O–C–O angle is 180°.',
      hint: 'Two electron domains on carbon: no lone pairs, so the bonds sit opposite each other.',
      check: (sim) => {
        const m = sim as MoleculesSim
        if (m.templateId !== 'co2') return false
        return Math.abs(m.measureAngle(0, 1, 2) - 180) < 0.5
      },
    },
    {
      id: 'over-coordinate',
      prompt: 'In unlimited mode, add a hydrogen to methane and watch the carbon leave its tetrahedral shape.',
      hint: 'Five bonds on one carbon is not a molecule any more — that is the point.',
      check: (sim) => {
        const m = sim as MoleculesSim
        return m.templateId === 'methane' && m.atoms.length > 5
      },
    },
]
