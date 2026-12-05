import type { SimManifest } from '../types'

export const manifest: SimManifest = {
  id: 'workbench',
  titleKey: 'sim.workbench.title',
  taglineKey: 'sim.workbench.tagline',
  subjects: ['physics'],
  gradeBands: ['11-12', 'university'],
  curriculum: [
    { standard: 'us-ngss', topic: 'forces-and-motion' },
    { standard: 'uk-alevel', topic: 'forces-and-motion' },
  ],
  controls: [
    { id: 'gx', label: 'Gravity X', unit: 'm/s²', min: -20, max: 20, step: 0.5 },
    { id: 'gy', label: 'Gravity Y', unit: 'm/s²', min: -20, max: 20, step: 0.5 },
    { id: 'gz', label: 'Gravity Z', unit: 'm/s²', min: -20, max: 20, step: 0.5 },
    { id: 'drag', label: 'Drag', min: 0, max: 2, step: 0.01 },
    { id: 'timeScale', label: 'Time scale', min: 0.2, max: 4, step: 0.2 },
  ],
}
