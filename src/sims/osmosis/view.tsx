import { useRef } from 'react'
import type { SimViewProps } from '../types'
import { useSimLoop } from '../shared/loop'
import { useCanvasRenderer, useCanvasSize } from '../shared/Stage2D'
import type { OsmosisSim } from './sim'

const WORLD_X = 14
const WORLD_Y = 10

export default function OsmosisView({ sim, running }: SimViewProps) {
  const osmosis = sim as OsmosisSim
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const size = useCanvasSize(canvasRef)

  useSimLoop(osmosis, { running })

  useCanvasRenderer(canvasRef, size, (ctx, size) => {
    const osm = osmosis
    const padding = 34
    const availableWidth = size.width - padding * 2
    const availableHeight = size.height - padding * 2
    const scale = Math.min(availableWidth / (WORLD_X * 2), availableHeight / WORLD_Y)
    const originX = size.width / 2
    const originY = size.height / 2
    const toScreenX = (x: number) => originX + x * scale
    const toScreenY = (y: number) => originY + y * scale

    // chambers
    ctx.fillStyle = '#0b0d10'
    ctx.fillRect(toScreenX(-WORLD_X), toScreenY(-WORLD_Y / 2), WORLD_X * scale, WORLD_Y * scale)
    ctx.fillStyle = '#0d1015'
    ctx.fillRect(toScreenX(0), toScreenY(-WORLD_Y / 2), WORLD_X * scale, WORLD_Y * scale)

    // membrane with open pores drawn as gaps
    const pores = Math.max(0, Math.round(osm.params.poreCount))
    ctx.fillStyle = '#2b323c'
    const membraneWidth = 5
    const membraneTop = toScreenY(-WORLD_Y / 2)
    const membraneHeight = WORLD_Y * scale
    if (pores === 0) {
      ctx.fillRect(toScreenX(0) - membraneWidth / 2, membraneTop, membraneWidth, membraneHeight)
    } else {
      const poreHeight = (WORLD_Y * 0.22 * pores * scale) / pores
      const gap = poreHeight
      const segmentCount = pores
      let y = membraneTop
      for (let p = 0; p < segmentCount; p++) {
        const segmentHeight = (membraneHeight - gap * segmentCount) / segmentCount
        if (segmentHeight > 0) ctx.fillRect(toScreenX(0) - membraneWidth / 2, y, membraneWidth, segmentHeight)
        y += segmentHeight + gap
      }
    }

    // particles: solvent first (faint), solute on top (amber)
    const drawParticle = (i: number, kind: 0 | 1) => {
      const px = toScreenX(osm.x[i])
      const py = toScreenY(osm.y[i])
      if (kind === 0) {
        ctx.fillRect(px - 0.8, py - 0.8, 1.6, 1.6)
      } else {
        ctx.fillRect(px - 1.6, py - 1.6, 3.2, 3.2)
      }
    }

    ctx.fillStyle = '#39424f'
    for (let i = 0; i < osm.count; i++) if (osm.kind[i] === 0) drawParticle(i, 0)
    ctx.fillStyle = '#f0a63c'
    for (let i = 0; i < osm.count; i++) if (osm.kind[i] === 1) drawParticle(i, 1)

    // labels
    ctx.fillStyle = '#98a2b0'
    ctx.font = '500 11px "IBM Plex Mono", monospace'
    ctx.textAlign = 'center'
    const leftConc = osm.concentration('left').toFixed(1)
    const rightConc = osm.concentration('right').toFixed(1)
    ctx.fillText(`${leftConc}`, toScreenX(-WORLD_X / 2), membraneTop - 12)
    ctx.fillText(`${rightConc}`, toScreenX(WORLD_X / 2), membraneTop - 12)
    ctx.fillStyle = '#626c79'
    ctx.fillText('solute per chamber (a.u.)', originX, membraneTop - 26)

    // chamber outline
    ctx.strokeStyle = '#1d222a'
    ctx.lineWidth = 1
    ctx.strokeRect(toScreenX(-WORLD_X), membraneTop, WORLD_X * 2 * scale, WORLD_Y * scale)
  })

  return (
    <div className="relative h-full w-full">
      <canvas ref={canvasRef} className="block h-full w-full" aria-label="Membrane diffusion particle chamber" />
    </div>
  )
}
