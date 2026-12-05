import { useEffect, useRef, useState } from 'react'

export interface CanvasSize {
  width: number
  height: number
  dpr: number
}

/** Keeps a canvas backing store in sync with its box, DPR capped at 2. */
export function useCanvasSize(ref: React.RefObject<HTMLCanvasElement | null>): CanvasSize {
  const [size, setSize] = useState<CanvasSize>({ width: 0, height: 0, dpr: 1 })

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const parent = canvas.parentElement
    if (!parent) return

    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect
      if (!rect) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const width = Math.max(1, Math.floor(rect.width))
      const height = Math.max(1, Math.floor(rect.height))
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      setSize({ width, height, dpr })
    })

    observer.observe(parent)
    return () => observer.disconnect()
  }, [ref])

  return size
}

/** Canvas2D render loop. `draw` receives a pre-scaled context in CSS pixels. */
export function useCanvasRenderer(
  ref: React.RefObject<HTMLCanvasElement | null>,
  size: CanvasSize,
  draw: (ctx: CanvasRenderingContext2D, size: CanvasSize) => void,
) {
  const drawRef = useRef(draw)
  drawRef.current = draw

  useEffect(() => {
    const canvas = ref.current
    if (!canvas || size.width === 0) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0
    const frame = () => {
      raf = requestAnimationFrame(frame)
      ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0)
      ctx.clearRect(0, 0, size.width, size.height)
      drawRef.current(ctx, size)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [ref, size])
}

/** Convert a pointer event to canvas CSS-pixel coordinates. */
export function pointerPosition(
  event: React.PointerEvent<HTMLCanvasElement>,
  canvas: HTMLCanvasElement,
): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect()
  return { x: event.clientX - rect.left, y: event.clientY - rect.top }
}
