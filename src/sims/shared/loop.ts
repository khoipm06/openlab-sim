import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { SimInstance } from '../types'

/**
 * Fixed-step driver. Simulation state advances at exactly 120 Hz regardless of
 * display refresh rate; renderers read interpolated state in their own rAF.
 * Caps catch-up work so a background tab or a slow frame cannot spiral.
 */
export const FIXED_DT = 1 / 120

const MAX_STEPS_PER_FRAME = 12

export function useSimLoop(sim: SimInstance, options?: { running?: boolean; onFrame?: () => void }) {
  const running = options?.running ?? true
  const onFrame = useRef(options?.onFrame)
  onFrame.current = options?.onFrame
  const runningRef = useRef(running)
  runningRef.current = running

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    let accumulator = 0

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const elapsed = Math.min((now - last) / 1000, 0.25)
      last = now

      if (runningRef.current) {
        if (document.hidden) {
          last = now
          accumulator = 0
        } else {
          accumulator += elapsed
          let steps = 0
          while (accumulator >= FIXED_DT && steps < MAX_STEPS_PER_FRAME) {
            sim.step(FIXED_DT)
            accumulator -= FIXED_DT
            steps++
          }
          if (steps >= MAX_STEPS_PER_FRAME) accumulator = 0
        }
      }

      onFrame.current?.()
    }

    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [sim])
}

/** Subscribe a component to parameter changes without polling. */
export function useSimVersion(sim: SimInstance) {
  return useSyncExternalStore(sim.subscribe, sim.getVersion, sim.getVersion)
}

/** Sample readouts at ~10 Hz — React never re-renders per frame. */
export function useReadout(sim: SimInstance, hz = 10): Record<string, string | number> {
  const [data, setData] = useState<Record<string, string | number>>(() => sim.readout())

  useEffect(() => {
    const id = window.setInterval(() => setData(sim.readout()), 1000 / hz)
    return () => window.clearInterval(id)
  }, [sim, hz])

  return data
}