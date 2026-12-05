import type { TaskSpec } from '../types'
import { CircuitsSim } from './sim'

export const tasks: TaskSpec[] = [
    {
      id: 'steady-state',
      prompt: 'Close S1 (S2 open) and wait for the current to reach its DC value V/(r0+R1).',
      hint: 'τ = L/(r0+R1). Watch the scope flatten out.',
      check: (sim) => {
        const c = sim as CircuitsSim
        const target = c.params.voltage / (c.params.rs + c.params.r1)
        return c.params.s1 === 1 && c.params.s2 === 0 && Math.abs(c.iL - target) < 0.02 * Math.max(Math.abs(target), 1)
      },
    },
    {
      id: 'freewheel',
      prompt: 'Charged the inductor, then open S1 with S2 closed and watch it decay through R3.',
      hint: 'With the source disconnected, the inductor drives its current through the discharge path alone.',
      check: (sim) => {
        const c = sim as CircuitsSim
        return c.peakIL > 0.2 && c.params.s1 === 0 && c.params.s2 === 1 && Math.abs(c.iL) < 0.05 * c.peakIL
      },
    },
    {
      id: 'instability',
      prompt: 'In unlimited mode, drive R1 negative and watch the model declare the circuit unstable.',
      hint: 'Negative loop resistance means the inductor never settles; energy grows without bound.',
      check: (sim) => {
        const c = sim as CircuitsSim
        return c.params.r1 < 0 && c.unstable
      },
    },
]
