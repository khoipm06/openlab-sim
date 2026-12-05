import type { TaskSpec } from '../types'
import { OrbitsSim } from './sim'

export const tasks: TaskSpec[] = [
    {
      id: 'circular',
      prompt: 'Set the launch speed so the probe goes around on a circular orbit.',
      hint: 'Circular speed v = √(GM/r) — for r = 12 that is √(1·1·1/12) ≈ 0.29 in these units... try the sliders.',
      check: (sim) => {
        const s = sim as OrbitsSim
        const probe = s.bodies.find((b) => b.isProjectile)
        return !!probe && probe.eccentricity < 0.05
      },
    },
    {
      id: 'escape',
      prompt: 'Launch the probe fast enough to escape the gravity well.',
      hint: 'Escape happens when the probe’s specific orbital energy turns positive.',
      check: (sim) => {
        const s = sim as OrbitsSim
        const probe = s.bodies.find((b) => b.isProjectile)
        return !!probe && probe.energy > 0
      },
    },
    {
      id: 'micro-gravity',
      prompt: 'In unlimited mode, switch gravity off and watch the probe fly dead straight.',
      hint: 'Gravity slider → 0. Straight-line motion means no centripetal acceleration.',
      check: (sim) => {
        const s = sim as OrbitsSim
        const probe = s.bodies.find((b) => b.isProjectile)
        if (!probe || s.params.gravity !== 0) return false
        return Math.abs(probe.eccentricity) < 1e-6
      },
    },
]
