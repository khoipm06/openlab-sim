import type { TaskSpec } from '../types'
import { OsmosisSim } from './sim'

export const tasks: TaskSpec[] = [
    {
      id: 'equilibrium',
      prompt: 'Run the chamber until solute concentrations match on both sides.',
      hint: 'Diffusion alone evens concentration out when the pores let solute through.',
      check: (sim) => {
        const osm = sim as OsmosisSim
        return Math.abs(osm.concentration('left') - osm.concentration('right')) < 1.5
      },
    },
    {
      id: 'gradient',
      prompt: 'Create a steep gradient: left side at least 5× the right side concentration.',
      hint: 'Raise solute on the left or drain the right — watch water follow the gradient.',
      check: (sim) => {
        const osm = sim as OsmosisSim
        const left = osm.concentration('left')
        const right = osm.concentration('right')
        return left / Math.max(right, 0.01) >= 5
      },
    },
    {
      id: 'selective',
      prompt: 'Make the membrane let water through but not solute, then watch osmosis do the work.',
      hint: 'Pore size below the solute radius (~0.32) is what makes a membrane semipermeable.',
      check: (sim) => {
        const osm = sim as OsmosisSim
        return osm.params.poreSize < 0.32 && osm.params.poreCount > 0
      },
    },
]
