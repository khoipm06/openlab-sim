import type { SimManifest } from '../types'

export const manifest: SimManifest = {
  id: 'osmosis',
  titleKey: 'sim.osmosis.title',
  taglineKey: 'sim.osmosis.tagline',
  subjects: ['biology', 'chemistry'],
  gradeBands: ['9-10', '11-12'],
  curriculum: [
    { standard: 'us-ngss', topic: 'cell-transport' },
    { standard: 'uk-gcse', topic: 'cell-transport' },
    { standard: 'vn-gdpt', topic: 'cell-transport' },
    { standard: 'ib-myp', topic: 'cell-transport' },
    { standard: 'in-cbse', topic: 'cell-transport' },
  ],
  controls: [
    { id: 'soluteLeft', label: 'Solute left', unit: 'a.u.', min: 0, max: 400, step: 5, kind: 'integer', sandboxMax: 4000 },
    { id: 'soluteRight', label: 'Solute right', unit: 'a.u.', min: 0, max: 400, step: 5, kind: 'integer', sandboxMax: 4000 },
    { id: 'poreSize', label: 'Pore size', min: 0.4, max: 3, step: 0.1, sandboxMax: 12 },
    { id: 'poreCount', label: 'Open pores', min: 0, max: 8, step: 1, kind: 'integer', sandboxMax: 64 },
    { id: 'temperature', label: 'Temperature', unit: 'K', min: 220, max: 400, step: 5, sandboxMax: 1200 },
    { id: 'timeScale', label: 'Time warp', min: 0.2, max: 4, step: 0.2, sandboxMax: 20 },
    { id: 'reverseFlow', label: 'Reverse osmosis', min: 0, max: 1, step: 1, kind: 'boolean' },
  ],
}