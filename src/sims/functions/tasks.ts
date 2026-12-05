import type { TaskSpec } from '../types'
import { FunctionsSim } from './sim'

export const tasks: TaskSpec[] = [
    {
      id: 'vertex-origin',
      prompt: 'Move the vertex of the parabola onto the origin.',
      hint: 'h sets the horizontal position of the vertex, k sets its height.',
      check: (sim) => {
        const fn = sim as FunctionsSim
        return fn.params.kind === 0 && Math.abs(fn.params.h) < 0.02 && Math.abs(fn.params.k) < 0.02
      },
    },
    {
      id: 'sine-standard',
      prompt: 'Turn the curve into a sine with amplitude 3 and period 2π, centred on y = 0.',
      hint: 'Amplitude is |a|. Period is 2π / |b|, so b = 1 gives 2π.',
      check: (sim) => {
        const fn = sim as FunctionsSim
        return fn.params.kind === 2 && Math.abs(Math.abs(fn.params.a) - 3) < 0.02 && Math.abs(fn.params.b - 1) < 0.02 && Math.abs(fn.params.k) < 0.02
      },
    },
    {
      id: 'flatten',
      prompt: 'Flatten the curve completely: with a = 0 and b = 0 it becomes the line y = k.',
      hint: 'Both shape parameters at zero leaves only the vertical shift.',
      check: (sim) => {
        const fn = sim as FunctionsSim
        return fn.params.a === 0 && fn.params.b === 0
      },
    },
]
