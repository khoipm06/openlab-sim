import { SimInstance } from '../types'

export interface CircuitsParams {
  [key: string]: number
  voltage: number
  rs: number
  r1: number
  l: number
  r3: number
  s1: number // main switch: 0 open, 1 closed
  s2: number // discharge switch across the inductor
}

export const CIRCUITS_DEFAULTS: CircuitsParams = {
  voltage: 12,
  rs: 0.5,
  r1: 4,
  l: 0.35,
  r3: 30,
  s1: 0,
  s2: 0,
}

/** History sample for the live scope. */
export interface ScopeSample {
  t: number
  iL: number
  iTotal: number
}

export class CircuitsSim extends SimInstance<CircuitsParams> {
  /** Current through the inductor (A). Positive when flowing in the drawn direction. */
  iL = 0
  /** Total current drawn from the source. */
  iTotal = 0
  /** Voltage across the parallel block (inductor / discharge resistor). */
  vA = 0
  /** Voltage after the internal resistance. */
  v2 = 0
  /** Peak inductor current since reset — used by the freewheel challenge. */
  peakIL = 0
  unstable = false

  constructor() {
    super()
    this.params = { ...CIRCUITS_DEFAULTS }
    this.reset(1)
  }

  reset(seed = 1) {
    this.seed = seed
    this.iL = 0
    this.iTotal = 0
    this.vA = 0
    this.v2 = this.params.voltage
    this.peakIL = 0
    this.unstable = false
    this.time = 0
    this.emit()
  }

  step(dt: number) {
    const { voltage, rs, r1, l, r3, s1, s2 } = this.params
    const loopR = rs + r1
    const dischargePath = s2 === 1 && r3 > 0

    if (l <= 0) {
      this.unstable = false
      this.iL = s1 === 1 ? voltage / Math.max(loopR, 1e-6) : 0
      this.publish(voltage, loopR)
      this.time += dt
      return
    }

    if (s1 === 0) {
      if (dischargePath) {
        // freewheeling: the inductor keeps pushing current through R3 only
        this.iL += (-(this.iL * r3) / l) * dt
      } else {
        // ideal switch opening an inductive circuit: current is forced off
        this.iL = 0
      }
    } else if (loopR <= 0 && !dischargePath) {
      // negative or zero loop resistance with the inductor in series: runaway
      this.unstable = true
    } else {
      // alpha captures the parallel discharge path when S2 is closed
      const alpha = dischargePath ? 1 + loopR / r3 : 1
      const denominator = Math.max(l * alpha, 1e-9)
      if (loopR <= 0) {
        this.unstable = true
      } else {
        this.iL += ((voltage - this.iL * loopR) / denominator) * dt
        this.unstable = false
      }
    }

    if (!Number.isFinite(this.iL)) this.unstable = true
    this.iL = Math.max(-1e6, Math.min(1e6, this.iL))
    this.peakIL = Math.max(this.peakIL, Math.abs(this.iL))
    this.publish(voltage, loopR)
    this.time += dt
  }

  private publish(voltage: number, loopR: number) {
    const { rs, r3, s1, s2 } = this.params
    const dischargePath = s2 === 1 && r3 > 0
    const closed = s1 === 1
    if (closed) {
      // the parallel block carries whatever voltage the loop leaves over
      this.vA = Math.max(-1e6, Math.min(1e6, voltage - this.iL * loopR))
      this.iTotal = dischargePath ? this.iL + this.vA / r3 : this.iL
    } else if (dischargePath) {
      this.vA = -this.iL * r3
      this.iTotal = 0
    } else {
      this.vA = 0
      this.iTotal = 0
    }
    this.v2 = voltage - this.iTotal * rs
  }

  readout(): Record<string, string | number> {
    const { r1, l, voltage } = this.params
    return {
      state: this.unstable ? 'unstable' : 'ok',
      iL: this.iL.toFixed(3),
      iTotal: this.iTotal.toFixed(3),
      vSource: voltage.toFixed(2),
      vAfterRs: this.v2.toFixed(2),
      vAcrossBlock: this.vA.toFixed(2),
      powerR1: (this.iTotal * this.iTotal * r1).toFixed(2),
      energyL: (0.5 * l * this.iL * this.iL).toFixed(3),
      time: this.time.toFixed(1),
    }
  }

  serialize(): Record<string, unknown> {
    return { ...this.params, iL: this.iL }
  }

  override deserialize(state: Record<string, unknown>) {
    for (const key of Object.keys(this.params) as (keyof CircuitsParams)[]) {
      const value = state[key]
      if (typeof value === 'number') this.params[key] = value
    }
    this.iL = typeof state.iL === 'number' ? state.iL : 0
    this.emit()
  }

  override describeChange(key: string, value: number): string {
    const labels: Record<keyof CircuitsParams, string> = {
      voltage: 'Source voltage',
      rs: 'Internal resistance',
      r1: 'Series resistor R1',
      l: 'Inductance L',
      r3: 'Discharge resistor R3',
      s1: 'Main switch',
      s2: 'Discharge switch',
    }
    return `${labels[key] ?? key} → ${value}`
  }
}