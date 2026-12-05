/**
 * Registry wiring. Manifests are static data, so the library sidebar renders
 * without pulling any view or physics code; view modules are loaded on demand.
 */
import { loadSim, registerSim, type SimModule, type SimFactory } from './registry'
import { manifest as chaosManifest } from './chaos/manifest'
import { manifest as circuitsManifest } from './circuits/manifest'
import { manifest as functionsManifest } from './functions/manifest'
import { manifest as moleculesManifest } from './molecules/manifest'
import { manifest as orbitsManifest } from './orbits/manifest'
import { manifest as osmosisManifest } from './osmosis/manifest'
import { manifest as workbenchManifest } from './workbench/manifest'

const orbitsFactory: SimFactory = () =>
  Promise.all([import('./orbits/sim'), import('./orbits/view'), import('./orbits/tasks')]).then(
    ([sim, view, tasks]) =>
      ({
        manifest: orbitsManifest,
        createSim: () => new sim.OrbitsSim(),
        View: view.default,
        tasks: tasks.tasks,
      }) satisfies SimModule,
  )

const chaosFactory: SimFactory = () =>
  Promise.all([import('./chaos/sim'), import('./chaos/view'), import('./chaos/tasks')]).then(
    ([sim, view, tasks]) =>
      ({
        manifest: chaosManifest,
        createSim: () => new sim.ChaosSim(),
        View: view.default,
        tasks: tasks.tasks,
      }) satisfies SimModule,
  )

const osmosisFactory: SimFactory = () =>
  Promise.all([import('./osmosis/sim'), import('./osmosis/view'), import('./osmosis/tasks')]).then(
    ([sim, view, tasks]) =>
      ({
        manifest: osmosisManifest,
        createSim: () => new sim.OsmosisSim(),
        View: view.default,
        tasks: tasks.tasks,
      }) satisfies SimModule,
  )

const functionsFactory: SimFactory = () =>
  Promise.all([import('./functions/sim'), import('./functions/view'), import('./functions/tasks')]).then(
    ([sim, view, tasks]) =>
      ({
        manifest: functionsManifest,
        createSim: () => new sim.FunctionsSim(),
        View: view.default,
        tasks: tasks.tasks,
      }) satisfies SimModule,
  )

const circuitsFactory: SimFactory = () =>
  Promise.all([import('./circuits/sim'), import('./circuits/view'), import('./circuits/tasks')]).then(
    ([sim, view, tasks]) =>
      ({
        manifest: circuitsManifest,
        createSim: () => new sim.CircuitsSim(),
        View: view.default,
        tasks: tasks.tasks,
      }) satisfies SimModule,
  )

const moleculesFactory: SimFactory = () =>
  Promise.all([import('./molecules/sim'), import('./molecules/view'), import('./molecules/tasks')]).then(
    ([sim, view, tasks]) =>
      ({
        manifest: moleculesManifest,
        createSim: () => new sim.MoleculesSim(),
        View: view.default,
        ExtraControls: view.ExtraControls,
        tasks: tasks.tasks,
      }) satisfies SimModule,
  )

const workbenchFactory: SimFactory = () =>
  Promise.all([import('./workbench/sim'), import('./workbench/view'), import('./workbench/tasks')]).then(
    ([sim, view, tasks]) =>
      ({
        manifest: workbenchManifest,
        createSim: () => new sim.WorkbenchSim(),
        View: view.default,
        tasks: tasks.tasks,
      }) satisfies SimModule,
  )

registerSim('chaos', chaosFactory, chaosManifest)
registerSim('circuits', circuitsFactory, circuitsManifest)
registerSim('functions', functionsFactory, functionsManifest)
registerSim('molecules', moleculesFactory, moleculesManifest)
registerSim('orbits', orbitsFactory, orbitsManifest)
registerSim('osmosis', osmosisFactory, osmosisManifest)
registerSim('workbench', workbenchFactory, workbenchManifest)

export { loadSim }
