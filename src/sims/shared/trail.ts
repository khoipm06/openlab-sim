/** Ring-buffer trail: fixed memory, no per-step allocation, render-ordered output. */
export class Trail {
  readonly data: Float32Array
  private head = 0
  private count = 0

  constructor(readonly capacity: number) {
    this.data = new Float32Array(capacity * 3)
  }

  push(x: number, y: number, z: number) {
    const i = this.head * 3
    this.data[i] = x
    this.data[i + 1] = y
    this.data[i + 2] = z
    this.head = (this.head + 1) % this.capacity
    if (this.count < this.capacity) this.count++
  }

  get length() {
    return this.count
  }

  clear() {
    this.head = 0
    this.count = 0
  }

  /** Write points oldest-first into `out` (length = count * 3). */
  writeOrdered(out: Float32Array) {
    const start = (this.head - this.count + this.capacity) % this.capacity
    for (let i = 0; i < this.count; i++) {
      const src = ((start + i) % this.capacity) * 3
      const dst = i * 3
      out[dst] = this.data[src]
      out[dst + 1] = this.data[src + 1]
      out[dst + 2] = this.data[src + 2]
    }
  }
}