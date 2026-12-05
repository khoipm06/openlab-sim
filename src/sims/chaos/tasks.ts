import type { TaskSpec } from '../types'
import { ChaosSim } from './sim'

export const tasks: TaskSpec[] = [
  {
    id: 'capture',
    prompt: 'Raise the attractor mass until every debris body is pulled inside 40 units.',
    hint: 'A stronger well bends every trajectory inward — watch the farthest-body readout.',
    check: (sim) => {
      const chaos = sim as ChaosSim
      const farthest = Number(chaos.readout().farthest)
      return Number.isFinite(farthest) && farthest < 40
    },
  },
  {
    id: 'zero-gravity',
    prompt: 'In unlimited mode, set gravity to zero and confirm the debris keeps its velocity.',
    hint: 'With no field, the bodies drift along straight lines at constant speed.',
    check: (sim) => {
      const chaos = sim as ChaosSim
      return chaos.params.gravity === 0
    },
  },
  {
    id: 'reverse',
    prompt: 'Make gravity negative: the well pushes instead of pulling, and the cloud flies apart.',
    hint: 'Negative gravity flips the direction of the field, not its magnitude.',
    check: (sim) => {
      const chaos = sim as ChaosSim
      return chaos.params.gravity < 0
    },
  },
]
