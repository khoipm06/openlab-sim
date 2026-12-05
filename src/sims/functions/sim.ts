import { SimInstance } from '../types'

export type CurveKind = 0 | 1 | 2 // 0 parabola, 1 cubic, 2 sine

export interface FunctionsParams {
  [key: string]: number
  kind: CurveKind
  a: number
  b: number
  h: number
  k: number
  probeX: number
}

export const FUNCTIONS_DEFAULTS: FunctionsParams = {
  kind: 0,
  a: 0.5,
  b: 0,
  h: 0,
  k: -2,
  probeX: 2,
}

export type CurveFn = (x: number) => number

export function makeCurve(kind: CurveKind, a: number, b: number, h: number, k: number): CurveFn {
  switch (kind) {
    case 1:
      return (x: number) => a * (x - h) ** 3 + b * (x - h) + k
    case 2:
      return (x: number) => a * Math.sin(b * (x - h)) + k
    default:
      return (x: number) => a * (x - h) ** 2 + b * (x - h) + k
  }
}

/** Numeric derivative, good enough for tangents at classroom precision. */
export function derivative(fn: CurveFn, x: number): number {
  const eps = 1e-4
  return (fn(x + eps) - fn(x - eps)) / (2 * eps)
}

/**
 * Real roots of the curve inside the window. Sign changes give crossing roots;
 * samples that touch y = 0 without crossing give tangential roots (a parabola
 * sitting on the axis still has one root).
 */
export function findRoots(fn: CurveFn, from: number, to: number, samples = 800): number[] {
  const roots: number[] = []
  const step = (to - from) / samples
  const tolerance = 1e-3

  const values: number[] = []
  for (let i = 0; i <= samples; i++) {
    const value = fn(from + i * step)
    values.push(Number.isFinite(value) ? value : Number.NaN)
  }

  let previous = values[0]
  let touchStart = -1
  for (let i = 1; i <= samples; i++) {
    const current = values[i]
    if (!Number.isFinite(previous) || !Number.isFinite(current)) {
      previous = current
      touchStart = -1
      continue
    }
    if (previous === 0) {
      roots.push(from + (i - 1) * step)
    } else if (previous * current < 0) {
      roots.push(from + (i - 1) * step + (step * previous) / (previous - current))
    }

    // tangential touch: the curve sits on the axis without crossing it
    if (Math.abs(current) <= tolerance) {
      if (touchStart < 0) touchStart = i - 1
    } else if (touchStart >= 0) {
      const run = i - touchStart
      if (run <= samples * 0.05) roots.push(from + (touchStart + i) * 0.5 * step)
      touchStart = -1
    }
    previous = current
  }

  if (touchStart >= 0 && samples - touchStart <= samples * 0.05) {
    roots.push(from + (touchStart + samples) * 0.5 * step)
  }

  // merge roots that the crossing and touching passes both reported
  roots.sort((a, b) => a - b)
  const merged: number[] = []
  for (const root of roots) {
    const last = merged[merged.length - 1]
    if (last === undefined || Math.abs(root - last) > step * 2) merged.push(root)
  }
  return merged
}

export class FunctionsSim extends SimInstance<FunctionsParams> {

  constructor() {
    super()
    this.params = { ...FUNCTIONS_DEFAULTS }
    this.reset(1)
  }

  reset(seed = 1) {
    this.seed = seed
    this.params = { ...FUNCTIONS_DEFAULTS }
    this.time = 0
    this.emit()
  }

  step(dt: number) {
    this.time += dt
  }

  curve(): CurveFn {
    const { kind, a, b, h, k } = this.params
    return makeCurve(kind, a, b, h, k)
  }

  readout(): Record<string, string | number> {
    const curve = this.curve()
    const { probeX } = this.params
    const value = curve(probeX)
    const slope = derivative(curve, probeX)
    return {
      probeX: probeX.toFixed(2),
      probeY: Number.isFinite(value) ? value.toFixed(3) : 'undefined',
      slope: Number.isFinite(slope) ? slope.toFixed(3) : 'undefined',
      curveType: ['parabola', 'cubic', 'sine'][this.params.kind],
    }
  }

  serialize(): Record<string, unknown> {
    return { ...this.params }
  }

  override deserialize(state: Record<string, unknown>) {
    for (const key of Object.keys(this.params) as (keyof FunctionsParams)[]) {
      const value = state[key]
      if (typeof value === 'number') this.params[key] = value
    }
    this.emit()
  }

  override describeChange(key: string, value: number): string {
    const labels: Record<keyof FunctionsParams, string> = {
      kind: 'Curve family',
      a: 'a',
      b: 'b',
      h: 'h',
      k: 'k',
      probeX: 'Probe x',
    }
    return `${labels[key] ?? key} → ${value}`
  }
}