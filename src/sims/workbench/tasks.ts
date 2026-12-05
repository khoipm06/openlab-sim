import type { TaskSpec } from '../types'
import { WorkbenchSim } from './sim'

export const tasks: TaskSpec[] = [
  {
    id: 'stack-three-boxes',
    prompt: 'Stack three boxes: place at least three box blocks and let them settle.',
    hint: 'Place boxes at different heights, then reduce their x and z values to line them up.',
    check: (sim) => {
      const workbench = sim as WorkbenchSim
      return workbench.blocks.filter((block) => block.kind === 'box').length >= 3
    },
  },
  {
    id: 'charge-interaction',
    prompt: 'Make charges interact: after 3 s, two opposite charges move relative to each other.',
    hint: 'Coulomb attraction bends their paths toward one another; watch the separation change over time.',
    check: (sim) => {
      const workbench = sim as WorkbenchSim
      if (workbench.time < 3) return false
      const charges = workbench.blocks.filter((block) => block.kind === 'charge')
      return charges.some((a, i) =>
        charges.some((b, j) => {
          if (i >= j || a.props.charge * b.props.charge >= 0) return false
          const distance = Math.hypot(a.props.x - b.props.x, a.props.y - b.props.y, a.props.z - b.props.z)
          if (distance < 2 || distance > 40) return false
          const va = workbench.velocityOf(a)
          const vb = workbench.velocityOf(b)
          return Math.hypot(va[0] - vb[0], va[1] - vb[1], va[2] - vb[2]) > 0.05
        }),
      )
    },
  },
  {
    id: 'negative-restitution',
    prompt: 'Give a ball negative restitution, then drop it on the ground.',
    hint: 'Negative restitution reverses the sign of the normal impulse instead of adding bounce.',
    check: (sim) => {
      const workbench = sim as WorkbenchSim
      return workbench.blocks.some((block) => block.kind === 'ball' && block.props.restitution < 0)
    },
  },
  {
    id: 'tall-ramp',
    prompt: 'Build a ramp taller than three units.',
    hint: 'Raise the ramp length property; its angle controls how steeply the slab rises.',
    check: (sim) => {
      const workbench = sim as WorkbenchSim
      return workbench.blocks.some((block) => block.kind === 'ramp' && block.props.length > 3)
    },
  },
]