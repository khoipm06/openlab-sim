import type { SimManifest } from '../types'

export const manifest: SimManifest = {
  id: 'chaos',
  titleKey: 'sim.chaos.title',
  taglineKey: 'sim.chaos.tagline',
  subjects: ['physics'],
  gradeBands: ['11-12', 'university'],
  curriculum: [
    { standard: 'us-ngss', topic: 'gravity-and-orbits', code: 'HS-PS2-4' },
    { standard: 'uk-alevel', topic: 'gravity-and-orbits', code: '3.7.2.1' },
    { standard: 'vn-gdpt', topic: 'gravity-and-orbits' },
    { standard: 'ib-dp', topic: 'gravity-and-orbits' },
    { standard: 'au-acara', topic: 'gravity-and-orbits' },
  ],
  controls: [
    {
      id: 'attractorMass',
      label: 'Attractor mass',
      min: 5,
      max: 200,
      step: 5,
      sandboxMin: 0,
      sandboxMax: 20000,
    },
    {
      id: 'gravity',
      label: 'Gravity',
      min: 0.2,
      max: 3,
      step: 0.1,
      sandboxMin: -3,
      sandboxMax: 10,
    },
    { id: 'debrisCount', label: 'Debris count', min: 4, max: 40, step: 1, kind: 'integer', sandboxMax: 64 },
    { id: 'debrisSize', label: 'Debris size', min: 0.8, max: 3, step: 0.1, sandboxMax: 8 },
    { id: 'restitution', label: 'Bounciness', min: 0.1, max: 1, step: 0.05, sandboxMax: 2 },
    { id: 'spawnRadius', label: 'Spawn radius', min: 14, max: 60, step: 2, kind: 'integer', sandboxMax: 200 },
    { id: 'spawnSpeed', label: 'Spawn speed', min: 2, max: 20, step: 1, sandboxMax: 200 },
    { id: 'timeScale', label: 'Time warp', min: 0.2, max: 4, step: 0.2, sandboxMax: 30 },
  ],
}