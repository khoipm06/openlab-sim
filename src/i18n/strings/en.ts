/**
 * Every user-visible string in the app lives here. Keys are flat and dotted so a
 * new locale is one file of the same shape — no framework, no pluralization
 * engine until a second language actually needs one.
 */
export const en = {
  'app.name': 'OpenLab Sim',
  'app.tagline': 'Interactive science, built to be broken.',
  'app.description':
    'Interactive 2D and 3D simulations for physics, chemistry, biology and math, with an unlimited sandbox mode.',

  'nav.label': 'Simulation library',
  'nav.search': 'Search simulations',
  'nav.filter.subject': 'Subject',
  'nav.filter.grade': 'Grade band',
  'nav.filter.standard': 'Curriculum standard',
  'nav.all': 'All',
  'nav.open': 'Open library',
  'nav.close': 'Close library',
  'nav.empty': 'No simulation matches these filters.',

  'subject.physics': 'Physics',
  'subject.chemistry': 'Chemistry',
  'subject.biology': 'Biology',
  'subject.math': 'Math',
  'subject.all': 'All subjects',

  'grade.k8': 'Middle school',
  'grade.9-10': 'Grades 9–10',
  'grade.11-12': 'Grades 11–12',
  'grade.university': 'University',

  'shell.sandbox': 'Unlimited mode',
  'shell.sandbox.hint': 'Removes guardrails: unlock parameter ranges and break the rules.',
  'shell.reset': 'Reset',
  'shell.pause': 'Pause',
  'shell.play': 'Play',
  'shell.share': 'Share',
  'shell.log': 'Experiment log',
  'shell.log.empty': 'Nothing logged yet. Change a parameter or fire a probe — every experiment lands here.',
  'shell.log.clear': 'Clear log',
  'shell.controls': 'Controls',
  'shell.measurements': 'Live measurements',
  'shell.curriculum': 'Curriculum links',
  'shell.challenges': 'Challenges',
  'shell.readout': 'Readout',

  'share.title': 'Share this simulation',
  'share.body': 'The link carries the current state, so the receiver opens exactly what you are looking at.',
  'share.copy': 'Copy link',
  'share.copied': 'Link copied',
  'share.close': 'Close',

  'sandbox.on': 'Unlimited mode is on — parameters are unbounded.',
  'sandbox.off': 'Unlimited mode off — parameters back to curriculum ranges.',

  'log.action': 'Action',
  'log.time': 'Time',
  'log.params': 'State',

  'sim.orbits.title': 'Projectiles & Orbits',
  'sim.orbits.tagline': 'Fire a probe, catch it in a gravity well, watch it miss forever.',
  'sim.molecules.title': 'Molecule Builder',
  'sim.molecules.tagline': 'Build a molecule, then tear it apart.',
  'sim.osmosis.title': 'Membrane & Osmosis',
  'sim.osmosis.tagline': 'Particles, pores and the slow squeeze of water.',
  'sim.functions.title': 'Functions & Geometry',
  'sim.functions.tagline': 'Drag a curve, watch a transformation happen.',
  'sim.circuits.title': 'Electric Circuits',
  'sim.circuits.tagline': 'Kirchhoff by hand, solved by machine.',
  'sim.chaos.title': 'Gravity Well',
  'sim.chaos.tagline': 'Pull space into a sphere and throw rigid bodies at it.',
  'sim.workbench.title': 'The Workbench',
  'sim.workbench.tagline': 'Place blocks, set any property, run it. Nothing is clamped.',

  'tasks.title': 'Challenges',
  'tasks.solved': 'Solved',
  'tasks.unsolved': 'Unsolved',
  'tasks.reset': 'Reset challenge',
} as const

export type Messages = { readonly [K in keyof typeof en]: string }
export type StringKey = keyof typeof en
