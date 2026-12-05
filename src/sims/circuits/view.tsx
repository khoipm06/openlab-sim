import { useEffect, useRef } from 'react'
import uPlot from 'uplot'
import 'uplot/dist/uPlot.min.css'
import type { SimViewProps } from '../types'
import { useSimLoop } from '../shared/loop'
import type { CircuitsSim } from './sim'

const W = 100
const H = 56
function Resistor({ x, y, label }: { x: number; y: number; label: string }) {
  const points = [
    [x - 4.8, y],
    [x - 3.6, y - 2.4],
    [x - 1.2, y + 2.4],
    [x + 1.2, y - 2.4],
    [x + 3.6, y + 2.4],
    [x + 4.8, y],
  ]
    .map(([px, py]) => `${px},${py}`)
    .join(' ')
  return (
    <g>
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth={0.9} strokeLinejoin="round" />
      <text x={x} y={y - 7.4} textAnchor="middle" fontSize={2.5} fill="currentColor" stroke="none" opacity={0.85}>
        {label}
      </text>
    </g>
  )
}

function VerticalResistor({ x, y, label }: { x: number; y: number; label: string }) {
  const points = [
    [x, y - 4.8],
    [x + 2.4, y - 3.6],
    [x - 2.4, y - 1.2],
    [x + 2.4, y + 1.2],
    [x - 2.4, y + 3.6],
    [x, y + 4.8],
  ]
    .map(([px, py]) => `${px},${py}`)
    .join(' ')
  return (
    <g>
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth={0.9} strokeLinejoin="round" />
      <text x={x + 3.6} y={y - 1.4} textAnchor="start" fontSize={2.5} fill="currentColor" stroke="none" opacity={0.85}>
        {label}
      </text>
    </g>
  )
}

function Inductor({ x, y, label }: { x: number; y: number; label: string }) {
  return (
    <g>
      <path
        d={`M ${x - 7} ${y} q 1.8 -3.6 3.6 0 q 1.8 3.6 3.6 0 q 1.8 -3.6 3.6 0 q 1.8 3.6 3.6 0`}
        fill="none"
        stroke="currentColor"
        strokeWidth={0.9}
      />
      <text x={x} y={y - 7.4} textAnchor="middle" fontSize={2.5} fill="currentColor" stroke="none" opacity={0.85}>
        {label}
      </text>
    </g>
  )
}

function Switch({ x, y, closed, label }: { x: number; y: number; closed: boolean; label: string }) {
  return (
    <g>
      <circle cx={x - 3} cy={y} r={0.9} fill="currentColor" />
      <circle cx={x + 3} cy={y} r={0.9} fill="currentColor" />
      <line
        x1={x - 2.4}
        y1={y}
        x2={closed ? x + 2.4 : x + 2.1}
        y2={closed ? y : y - 3.6}
        stroke="currentColor"
        strokeWidth={0.9}
      />
      <text x={x} y={y + 5.2} textAnchor="middle" fontSize={2.5} fill="currentColor" stroke="none" opacity={0.8}>
        {label}
      </text>
    </g>
  )
}

export default function CircuitsView({ sim, running }: SimViewProps) {
  const circuits = sim as CircuitsSim
  const scopeRef = useRef<HTMLDivElement>(null)
  const plotRef = useRef<uPlot | null>(null)
  const dataRef = useRef<{ t: number[]; iL: number[]; iTotal: number[] }>({ t: [], iL: [], iTotal: [] })

  useSimLoop(circuits, { running })

  const { params, iL, iTotal, vA, v2, unstable } = circuits

  // scope chart
  useEffect(() => {
    const host = scopeRef.current
    if (!host) return

    const options: uPlot.Options = {
      width: host.clientWidth || 480,
      height: 132,
      scales: { x: { time: false } },
      series: [
        {},
        { label: 'i(L)', stroke: '#f0a63c', width: 2 },
        { label: 'i(source)', stroke: '#7f9ab5', width: 1.5 },
      ],
      axes: [
        {
          stroke: '#626c79',
          grid: { stroke: '#1d222a' },
          ticks: { stroke: '#1d222a' },
          font: '10px "IBM Plex Mono", monospace',
          size: 26,
        },
        {
          stroke: '#626c79',
          grid: { stroke: '#1d222a' },
          ticks: { stroke: '#1d222a' },
          font: '10px "IBM Plex Mono", monospace',
          size: 34,
        },
      ],
      legend: { show: false },
      cursor: { show: false },
    }

    const plot = new uPlot(options, [[], [], []], host)
    plotRef.current = plot

    const observer = new ResizeObserver(() => plot.setSize({ width: host.clientWidth || 480, height: 132 }))
    observer.observe(host)
    return () => {
      observer.disconnect()
      plot.destroy()
      plotRef.current = null
    }
  }, [])

  // sample the trace at 100 Hz
  useEffect(() => {
    const id = window.setInterval(() => {
      const data = dataRef.current
      data.t.push(circuits.time)
      data.iL.push(circuits.iL)
      data.iTotal.push(circuits.iTotal)
      if (data.t.length > 600) {
        data.t.shift()
        data.iL.shift()
        data.iTotal.shift()
      }
      plotRef.current?.setData([data.t, data.iL, data.iTotal])
    }, 10)
    return () => window.clearInterval(id)
  }, [circuits])

  const flowSeconds = Math.max(0.12, 1.2 - Math.min(Math.abs(iTotal), 2) * 0.45)
  const wireDash = iTotal === 0 ? undefined : '1.6 3.4'
  const flowClass = wireDash ? 'flow' : undefined

  return (
    <div className="grid h-full grid-rows-[minmax(0,1fr)_auto] gap-3 p-4">
      <div className="min-h-0 overflow-hidden">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img" aria-label="LR circuit schematic">
          <style>{`@keyframes dashflow { to { stroke-dashoffset: -5; } } .flow { animation: dashflow ${flowSeconds.toFixed(2)}s linear infinite; }`}</style>
          <g className="text-ink-soft" fill="none" stroke="currentColor" strokeWidth={0.9}>
            {/* battery (source, drawn vertically on the left) */}
            <path d="M 10 22 L 10 26" />
            <line x1={7.4} y1={27} x2={12.6} y2={27} strokeWidth={1.8} />
            <path d="M 10 30 L 10 32" />
            <line x1={8.2} y1={33} x2={11.8} y2={33} strokeWidth={1.1} />
            <path d="M 10 36 L 10 44" />
            <text x={13.5} y={30.5} fontSize={3} fill="currentColor" stroke="none">
              {params.voltage.toFixed(1)} V
            </text>

            {/* top rail: battery → r0 → S1 → R1 → node A */}
            <path d="M 10 22 L 16 22" strokeDasharray={wireDash} className={flowClass} />
            <Resistor x={21} y={22} label={`r₀ ${params.rs.toFixed(2)}Ω`} />
            <path d="M 26 22 L 31 22" strokeDasharray={wireDash} className={flowClass} />
            <Switch x={34} y={22} closed={params.s1 === 1} label="S1" />
            <path d="M 37 22 L 42 22" strokeDasharray={wireDash} className={flowClass} />
            <Resistor x={47} y={22} label={`R1 ${params.r1.toFixed(1)}Ω`} />
            <path d="M 52 22 L 62 22" strokeDasharray={wireDash} className={flowClass} />

            {/* branch 1: node A → inductor → bottom rail */}
            <path d="M 62 22 L 62 28" strokeDasharray={wireDash} className={flowClass} />
            <Inductor x={62} y={34} label={`L ${params.l.toFixed(2)}H`} />
            <path d="M 70 34 L 78 34" strokeDasharray={wireDash} className={flowClass} />
            <path d="M 78 34 L 78 44" strokeDasharray={wireDash} className={flowClass} />

            {/* branch 2: node A → S2 → R3 → bottom rail */}
            <path d="M 62 22 L 86 22" strokeDasharray={wireDash} className={flowClass} />
            <path d="M 86 22 L 86 25" strokeDasharray={wireDash} className={flowClass} />
            <Switch x={86} y={28} closed={params.s2 === 1} label="S2" />
            <path d="M 86 31 L 86 32" strokeDasharray={wireDash} className={flowClass} />
            <VerticalResistor x={86} y={38} label={`R3 ${params.r3.toFixed(0)}Ω`} />
            <path d="M 86 42 L 86 44" strokeDasharray={wireDash} className={flowClass} />

            {/* bottom rail */}
            <path d="M 78 44 L 82 44" />
            <path d="M 82 44 L 86 44" />
            <path d="M 10 44 L 78 44" />

            {/* node markers and readouts */}
            <circle cx={62} cy={22} r={0.8} fill="#f0a63c" stroke="none" />
            <text x={62} y={17.6} textAnchor="middle" fontSize={2.8} fill="#f0a63c" stroke="none">
              V_A {vA.toFixed(2)}V
            </text>
            <text x={49} y={50} textAnchor="middle" fontSize={2.7} fill="#7f9ab5" stroke="none">
              i(L) {iL.toFixed(3)}A · i {iTotal.toFixed(3)}A · V₂ {v2.toFixed(2)}V
            </text>
          </g>

          {unstable ? (
            <text x={W / 2} y={7} textAnchor="middle" fontSize={3.4} fill="#e0704f" stroke="none">
              unstable parameters — no physical solution
            </text>
          ) : null}
        </svg>
      </div>

      <div ref={scopeRef} className="h-[132px] w-full overflow-hidden rounded-md border border-line bg-panel" />
    </div>
  )
}