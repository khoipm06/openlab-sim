# OpenLab Sim

Interactive 2D and 3D science simulations for high school and university, built
to be broken. Every simulation has a curriculum range and an unlimited mode that
removes the guardrails, so students can ask "what if I do this?" instead of
"which value is correct?".

Built with TypeScript, React 19, Vite, React Three Fiber, Rapier physics and
Tailwind v4. No accounts, no backend: the app is a static site, and simulation
state lives in the browser and in shareable links.

## Adding an experiment

The library lists *experiments*, not engines. An experiment points at an engine
core, presets its parameters, and carries the lesson text. Adding one is a data
edit:

`src/content/experiments/<topic>.json`

```json
[
  {
    "id": "osmosis-gradient-01",
    "engine": "osmosis",
    "title": "Diffusion across a semipermeable membrane",
    "summary": "Two chambers, one membrane, one gradient to watch.",
    "subject": "biology",
    "gradeBands": ["9-10", "11-12"],
    "topics": ["cell-transport"],
    "curriculum": [{ "standard": "us-ngss", "topic": "cell-transport" }],
    "params": { "soluteLeft": 200, "soluteRight": 20 },
    "lesson": {
      "objective": "Explain why particles move from high to low concentration.",
      "theory": "Two sentences of the physics, at the reader's level.",
      "steps": ["Set the left chamber to 200.", "Run for 20 s.", "Compare."],
      "questions": ["What happens to the concentrations after a minute?"]
    }
  }
]
```

Rules for the lesson text: state the objective without announcing it, keep the
theory to the amount a learner needs before touching the controls, and write
questions that the experiment actually answers. No filler, no praise, no
marketing.

## Simulations

| Simulation | Domain | What it teaches | What unlimited mode allows |
| --- | --- | --- | --- |
| Projectiles & Orbits | Physics | Gravity, escape speed, eccentricity, orbital energy | Masses from 0 to 10 000 M☉, negative gravity, 100× time warp |
| Molecule Builder | Chemistry | VSEPR geometry, bond angles, lone pairs, bond order | Strip every bond, over-coordinate carbon, scramble positions |
| Membrane & Osmosis | Biology, Chemistry | Diffusion, semipermeable membranes, concentration gradients | 4 000 solute per chamber, pores that shut or gap wide, reverse osmosis |
| Functions & Geometry | Math | Curve families, transformations, roots, tangents | Coefficients from −50 to 50, flat or wild curves |
| Electric Circuits | Physics | Kirchhoff's laws, LR transients, time constants | Negative resistance, short circuits, zero-ohm loops |
| Gravity Well | Physics | Central fields, N-body motion, collisions | Negative mass, zero gravity, 64 colliding debris bodies |

## Quickstart

```bash
pnpm install
pnpm dev          # http://localhost:5173
```

| Command | Purpose |
| --- | --- |
| `pnpm build` | Production build to `dist/` |
| `pnpm preview` | Serve the production build |
| `pnpm typecheck` | TypeScript strict check |
| `pnpm test` | Simulation core tests (Vitest) |
| `pnpm test:e2e` | Navigation smoke tests (Playwright) |
| `pnpm deploy` | Build and deploy to Cloudflare Pages |

## How a simulation is built

One folder per simulation, `src/sims/<id>/`:

- `manifest.ts` — static metadata: subjects, grade bands, curriculum links, controls with normal and unlimited ranges
- `sim.ts` — the simulation core: pure TypeScript, no React, no DOM, fixed 120 Hz timestep, seeded randomness
- `view.tsx` — the stage: React Three Fiber for 3D, canvas2D for particles and plots, SVG for schematics
- `tasks.ts` — challenges with check functions evaluated against the live core

Cores are testable in isolation: each has a Vitest file asserting physical
invariants (energy signs, equilibrium trends, Ohm's law and τ = L/R,
templates' bond angles) rather than implementation internals.

## Curriculum coverage

Standards live in `content/curriculum/`, one JSON file per system with real
codes and source links: US NGSS and AP, UK GCSE and A-level, Vietnam GDPT 2018,
IB MYP and DP, India CBSE, China, Japan and Australia. Adding a country is one
data file — simulations reference standards by topic, so the library filter and
the per-simulation curriculum links pick it up automatically.

## Deploy

Static output deploys to Cloudflare Pages from GitHub Actions on every push to
`main`. The workflow needs `CLOUDFLARE_API_TOKEN` as a repository secret
(Pages:Edit scope).

## License

MIT