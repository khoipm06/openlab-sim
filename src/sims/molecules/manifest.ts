import type { SimManifest } from '../types'
import { TEMPLATES } from './data'

export const manifest: SimManifest = {
  id: 'molecules',
  titleKey: 'sim.molecules.title',
  taglineKey: 'sim.molecules.tagline',
  subjects: ['chemistry'],
  gradeBands: ['9-10', '11-12', 'university'],
  curriculum: [
    { standard: 'us-ngss', topic: 'molecular-structure', code: 'HS-PS1-1' },
    { standard: 'us-ap', topic: 'molecular-structure', code: 'AP Chemistry Unit 1' },
    { standard: 'uk-gcse', topic: 'molecular-structure' },
    { standard: 'uk-alevel', topic: 'molecular-structure', code: '3.1.3.2' },
    { standard: 'vn-gdpt', topic: 'molecular-structure' },
    { standard: 'ib-dp', topic: 'molecular-structure', code: 'Structure 1.2' },
    { standard: 'in-cbse', topic: 'molecular-structure' },
    { standard: 'cn-curriculum', topic: 'molecular-structure' },
    { standard: 'jp-mext', topic: 'molecular-structure' },
  ],
  controls: [
    {
      id: 'template',
      label: 'Molecule',
      min: 0,
      max: TEMPLATES.length - 1,
      step: 1,
      kind: 'integer',
    },
    { id: 'bondScale', label: 'Bond length scale', min: 0.5, max: 2, step: 0.05, sandboxMax: 8 },
    { id: 'showLonePairs', label: 'Show lone pairs', min: 0, max: 1, step: 1, kind: 'boolean' },
    { id: 'spaceFilling', label: 'Space-filling mode', min: 0, max: 1, step: 1, kind: 'boolean' },
  ],
}