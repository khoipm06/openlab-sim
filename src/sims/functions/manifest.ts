import type { SimManifest } from '../types'

export const manifest: SimManifest = {
  id: 'functions',
  titleKey: 'sim.functions.title',
  taglineKey: 'sim.functions.tagline',
  subjects: ['math'],
  gradeBands: ['9-10', '11-12', 'university'],
  curriculum: [
    { standard: 'us-ngss', topic: 'functions-and-graphing' },
    { standard: 'us-ap', topic: 'functions-and-graphing' },
    { standard: 'uk-gcse', topic: 'functions-and-graphing' },
    { standard: 'uk-alevel', topic: 'functions-and-graphing' },
    { standard: 'vn-gdpt', topic: 'functions-and-graphing' },
    { standard: 'ib-dp', topic: 'functions-and-graphing' },
    { standard: 'au-acara', topic: 'functions-and-graphing' },
  ],
  controls: [
    { id: 'kind', label: 'Curve family', min: 0, max: 2, step: 1, kind: 'integer' },
    { id: 'a', label: 'a', min: -3, max: 3, step: 0.05, sandboxMin: -50, sandboxMax: 50 },
    { id: 'b', label: 'b', min: -3, max: 3, step: 0.05, sandboxMin: -50, sandboxMax: 50 },
    { id: 'h', label: 'h (shift)', min: -6, max: 6, step: 0.1, sandboxMin: -100, sandboxMax: 100 },
    { id: 'k', label: 'k (shift)', min: -6, max: 6, step: 0.1, sandboxMin: -100, sandboxMax: 100 },
    { id: 'probeX', label: 'Probe x', min: -8, max: 8, step: 0.1, sandboxMin: -100, sandboxMax: 100 },
  ],
}
