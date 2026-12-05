import type { SimManifest } from '../types'

export const manifest: SimManifest = {
  id: 'circuits',
  titleKey: 'sim.circuits.title',
  taglineKey: 'sim.circuits.tagline',
  subjects: ['physics'],
  gradeBands: ['11-12', 'university'],
  curriculum: [
    { standard: 'us-ngss', topic: 'electric-circuits', code: 'HS-PS3-5' },
    { standard: 'uk-alevel', topic: 'electric-circuits', code: '3.5.1.1' },
    { standard: 'uk-gcse', topic: 'electric-circuits' },
    { standard: 'vn-gdpt', topic: 'electric-circuits' },
    { standard: 'ib-dp', topic: 'electric-circuits' },
    { standard: 'in-cbse', topic: 'electric-circuits' },
    { standard: 'cn-curriculum', topic: 'electric-circuits' },
    { standard: 'au-acara', topic: 'electric-circuits' },
  ],
  controls: [
    { id: 'voltage', label: 'Source voltage', unit: 'V', min: 0, max: 12, step: 0.5, sandboxMax: 240 },
    { id: 'rs', label: 'Internal resistance', unit: 'Ω', min: 0.05, max: 5, step: 0.05, sandboxMax: 100 },
    { id: 'r1', label: 'Series resistor R1', unit: 'Ω', min: 0.5, max: 20, step: 0.5, sandboxMin: -20, sandboxMax: 500 },
    { id: 'l', label: 'Inductance L', unit: 'H', min: 0.02, max: 2, step: 0.02, sandboxMax: 50 },
    { id: 'r3', label: 'Discharge resistor R3', unit: 'Ω', min: 5, max: 200, step: 5, sandboxMin: 0, sandboxMax: 2000 },
    { id: 's1', label: 'Main switch S1', min: 0, max: 1, step: 1, kind: 'boolean' },
    { id: 's2', label: 'Discharge switch S2', min: 0, max: 1, step: 1, kind: 'boolean' },
  ],
}