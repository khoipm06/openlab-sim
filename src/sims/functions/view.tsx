import { useRef, useState } from 'react'
import type { SimViewProps } from '../types'
import { useSimLoop } from '../shared/loop'
import { pointerPosition, useCanvasRenderer, useCanvasSize } from '../shared/Stage2D'
import { derivative, findRoots, makeCurve } from './sim'
import type { FunctionsSim } from './sim'

const SPAN = 11 // world units visible from -SPAN..SPAN on x and y

type DragTarget = 'probe' | 'vertex' | null

export default function FunctionsView({ sim, running }: SimViewProps) {
  const functions = sim as FunctionsSim
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const size = useCanvasSize(canvasRef)
  const [drag, setDrag] = useState<DragTarget>(null)

  useSimLoop(functions, { running })

  useCanvasRenderer(canvasRef, size, (ctx, view) => {
    const params = functions.params
    const { width, height } = view
    const midX = width / 2
    const midY = height / 2
    const unit = Math.min(width, height) / (SPAN * 2)
    const toScreenX = (x: number) => midX + x * unit
    const toScreenY = (y: number) => midY - y * unit

    // grid + axes
    ctx.lineWidth = 1
    for (let g = -SPAN; g <= SPAN; g++) {
      ctx.strokeStyle = g === 0 ? '#2b323c' : '#161a20'
      ctx.beginPath()
      ctx.moveTo(toScreenX(g), 0)
      ctx.lineTo(toScreenX(g), height)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(0, toScreenY(g))
      ctx.lineTo(width, toScreenY(g))
      ctx.stroke()
    }

    const curve = makeCurve(params.kind, params.a, params.b, params.h, params.k)

    // curve
    ctx.strokeStyle = '#f0a63c'
    ctx.lineWidth = 2
    ctx.beginPath()
    let started = false
    for (let px = 0; px <= width; px += 1) {
      const worldX = (px - midX) / unit
      const value = curve(worldX)
      if (!Number.isFinite(value)) {
        started = false
        continue
      }
      const py = toScreenY(value)
      if (py < -height || py > height * 2) {
        started = false
        continue
      }
      if (!started) {
        ctx.moveTo(px, py)
        started = true
      } else {
        ctx.lineTo(px, py)
      }
    }
    ctx.stroke()

    // roots
    const roots = findRoots(curve, -SPAN, SPAN)
    ctx.fillStyle = '#3fc39b'
    for (const root of roots) {
      ctx.beginPath()
      ctx.arc(toScreenX(root), toScreenY(0), 4, 0, Math.PI * 2)
      ctx.fill()
    }

    // vertex / inflection handle at (h, k)
    const handleX = toScreenX(params.h)
    const handleY = toScreenY(params.k)
    ctx.strokeStyle = '#7f9ab5'
    ctx.lineWidth = 1.25
    ctx.beginPath()
    ctx.arc(handleX, handleY, 9, 0, Math.PI * 2)
    ctx.stroke()

    // tangent line at the probe
    const probeY = curve(params.probeX)
    if (Number.isFinite(probeY)) {
      const slope = derivative(curve, params.probeX)
      ctx.strokeStyle = '#e0704f'
      ctx.lineWidth = 1.5
      ctx.setLineDash([6, 5])
      ctx.beginPath()
      ctx.moveTo(toScreenX(params.probeX - 3), toScreenY(probeY - slope * 3))
      ctx.lineTo(toScreenX(params.probeX + 3), toScreenY(probeY + slope * 3))
      ctx.stroke()
      ctx.setLineDash([])

      ctx.fillStyle = '#e0704f'
      ctx.beginPath()
      ctx.arc(toScreenX(params.probeX), toScreenY(probeY), 5.5, 0, Math.PI * 2)
      ctx.fill()
    }

    // axis tick values so the plot can be read against the readout panel
    ctx.fillStyle = '#7c8696'
    ctx.font = '500 10px "IBM Plex Mono", monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    for (let tick = -SPAN + 2; tick <= SPAN - 2; tick += 2) {
      if (tick === 0) continue
      ctx.fillText(`${tick}`, toScreenX(tick), midY + 5)
    }
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    for (let tick = -SPAN + 2; tick <= SPAN - 2; tick += 2) {
      if (tick === 0) continue
      ctx.fillText(`${tick}`, midX - 6, toScreenY(tick))
    }

    // origin marker
    ctx.fillStyle = '#626c79'
    ctx.beginPath()
    ctx.arc(midX, midY, 1.8, 0, Math.PI * 2)
    ctx.fill()
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    ctx.fillText('0', midX + 5, midY + 12)
  })

  const pickTarget = (event: React.PointerEvent<HTMLCanvasElement>): DragTarget => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const { x, y } = pointerPosition(event, canvas)
    const { width, height } = canvas.getBoundingClientRect()
    const unit = Math.min(width, height) / (SPAN * 2)
    const handleX = width / 2 + functions.params.h * unit
    const handleY = height / 2 - functions.params.k * unit
    const probeX = width / 2 + functions.params.probeX * unit
    if (Math.hypot(x - handleX, y - handleY) < 16) return 'vertex'
    if (Math.abs(x - probeX) < 16) return 'probe'
    return null
  }

  const move = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas || !drag) return
    const { x, y } = pointerPosition(event, canvas)
    const rect = canvas.getBoundingClientRect()
    const unit = Math.min(rect.width, rect.height) / (SPAN * 2)
    if (drag === 'probe') {
      functions.setParam('probeX', Math.round(((x - rect.width / 2) / unit) * 100) / 100)
    } else {
      const sandboxMax = 100
      const h = Math.round(((x - rect.width / 2) / unit) * 100) / 100
      const k = Math.round((-(y - rect.height / 2) / unit) * 100) / 100
      const limit = (v: number) => Math.max(-sandboxMax, Math.min(sandboxMax, v))
      functions.setParam('h', limit(h))
      functions.setParam('k', limit(k))
    }
  }

  return (
    <div className="relative h-full w-full">
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        aria-label="Interactive function plot with draggable controls"
        onPointerDown={(event) => {
          const target = pickTarget(event)
          setDrag(target)
          if (target === 'probe' || target === 'vertex') event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerMove={move}
        onPointerUp={() => setDrag(null)}
        onPointerCancel={() => setDrag(null)}
      />
    </div>
  )
}