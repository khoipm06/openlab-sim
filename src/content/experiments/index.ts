/**
 * The experiment catalog: every library entry. Each experiment points at an
 * engine core, presets its parameters, and carries the lesson. Adding an
 * experiment is a data edit in this folder (see README).
 */
import bioChemistry from './bio-chemistry-osmosis.json'
import chemistryMolecules from './chemistry-molecules.json'
import mathFunctions from './math-functions.json'
import physicsCircuits from './physics-circuits.json'
import physicsChaos from './physics-chaos.json'
import physicsOrbits from './physics-orbits.json'
import type { CurriculumRef, Subject } from '../../sims/types'

export interface Lesson {
  objective: string
  theory: string
  steps: string[]
  questions: string[]
}

export interface Experiment {
  id: string
  engine: string
  title: string
  summary: string
  subject: Subject
  gradeBands: string[]
  topics: string[]
  curriculum: CurriculumRef[]
  params: Record<string, number>
  lesson: Lesson
}

/** Preset experiments for the builder engine, defined in code. */
const WORKBENCH_EXPERIMENTS: Experiment[] = [
  {
    id: 'workbench-free-build',
    engine: 'workbench',
    title: 'Free build',
    summary: 'Empty floor, full palette, every property editable, nothing clamped.',
    subject: 'physics',
    gradeBands: ['11-12', 'university'],
    topics: ['forces-and-motion'],
    curriculum: [{ standard: 'us-ngss', topic: 'forces-and-motion' }],
    params: { gx: 0, gy: -9.8, gz: 0, drag: 0.02, timeScale: 1 },
    lesson: {
      objective: 'Build a system and predict what happens before you run it.',
      theory:
        'Everything on this floor obeys Newtonian mechanics plus the fields you set. Mass changes inertia, not falling speed; restitution above 1 adds energy; drag bleeds it off.',
      steps: [
        'Pick a block from the palette and click the floor to place it.',
        'Select the block and edit any property — no value is refused.',
        'Run and compare what you saw with what you expected.',
      ],
      questions: [
        'What changes when a ball has the mass of a planet?',
        'Can you build something that never comes to rest?',
      ],
    },
  },
  {
    id: 'workbench-bouncing',
    engine: 'workbench',
    title: 'Bounce ledger',
    summary: 'Stack boxes and balls, then tune restitution until the pile stops moving.',
    subject: 'physics',
    gradeBands: ['9-10', '11-12'],
    topics: ['forces-and-motion'],
    curriculum: [{ standard: 'us-ngss', topic: 'forces-and-motion' }],
    params: { gx: 0, gy: -9.8, gz: 0, drag: 0.05, timeScale: 1 },
    lesson: {
      objective: 'Relate a collision coefficient to the energy left after impact.',
      theory:
        'The bounce height is the restitution coefficient squared times the drop height. Real balls sit near 0.6; above 1 they gain energy each bounce.',
      steps: [
        'Place a ball and a ramp.',
        'Set the ball restitution to 0.9 and let it drop onto the ramp.',
        'Raise restitution past 1 and watch the total energy grow.',
      ],
      questions: ['What restitution stops the pile?', 'Where does the lost energy go?'],
    },
  },
  {
    id: 'workbench-charges',
    engine: 'workbench',
    title: 'Charge cluster',
    summary: 'Anchors and like charges with no limit on how strong a charge you can set.',
    subject: 'physics',
    gradeBands: ['11-12', 'university'],
    topics: ['forces-and-motion'],
    curriculum: [{ standard: 'uk-alevel', topic: 'forces-and-motion' }],
    params: { gx: 0, gy: -2, gz: 0, drag: 0, timeScale: 1 },
    lesson: {
      objective: 'Balance a Coulomb field against gravity and see which one wins.',
      theory:
        'Two like charges push apart with a force proportional to the product of their charges divided by the square of the separation. Gravity pulls both downwards; set the field strength so the two cancel.',
      steps: [
        'Place an anchor and two like charges around it.',
        'Give the charges inward velocity for a slow orbit.',
        'Double one charge and see the orbit become an ellipse.',
      ],
      questions: ['What charge balances gravity at this distance?', 'Why does the orbit precess?'],
    },
  },
]

const fromJson = (value: unknown): Experiment[] => value as Experiment[]

export const EXPERIMENTS: Experiment[] = [
  ...fromJson(physicsOrbits),
  ...fromJson(physicsChaos),
  ...fromJson(bioChemistry),
  ...fromJson(mathFunctions),
  ...fromJson(physicsCircuits),
  ...fromJson(chemistryMolecules),
  ...WORKBENCH_EXPERIMENTS,
]

const byId = new Map(EXPERIMENTS.map((experiment) => [experiment.id, experiment]))

export function experimentById(id: string): Experiment | undefined {
  return byId.get(id)
}

export function experimentsForEngine(engine: string): Experiment[] {
  return EXPERIMENTS.filter((experiment) => experiment.engine === engine)
}

export const ENGINE_TITLES: Record<string, string> = {
  orbits: 'Projectiles & Orbits',
  chaos: 'Gravity Well',
  osmosis: 'Membrane & Osmosis',
  functions: 'Functions & Geometry',
  circuits: 'Electric Circuits',
  molecules: 'Molecule Builder',
  workbench: 'The Workbench',
}

export const ENGINE_ORDER = [
  'workbench',
  'orbits',
  'chaos',
  'osmosis',
  'functions',
  'circuits',
  'molecules',
] as const

/** Distinct curriculum standards covered by the catalog, for the filter. */
export function catalogStandards(): { standard: string; topic: string }[] {
  const seen = new Set<string>()
  for (const experiment of EXPERIMENTS) {
    for (const ref of experiment.curriculum) seen.add(`${ref.standard}:${ref.topic}`)
  }
  return [...seen].map((entry) => {
    const [standard, topic] = entry.split(':')
    return { standard, topic }
  })
}