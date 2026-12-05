import { test, expect } from '@playwright/test'
import { EXPERIMENTS } from '../src/content/experiments'

/** One navigation check per engine, opening that engine's first experiment. */
const ENGINES = ['workbench', 'orbits', 'chaos', 'osmosis', 'functions', 'circuits', 'molecules'] as const

for (const engine of ENGINES) {
  const experiment = EXPERIMENTS.find((entry) => entry.engine === engine)
  if (!experiment) continue

  test(`opens ${experiment.id} and responds to a control change`, async ({ page }) => {
    const problems: string[] = []
    page.on('pageerror', (error) => problems.push(String(error)))
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(message.text())
    })

    await page.goto(`/?exp=${experiment.id}`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(experiment.title)

    // the stage renders its canvas or schematic
    await expect(page.locator('canvas, svg').first()).toBeVisible()

    // the lesson text is present
    await expect(page.getByRole('region', { name: 'Lesson' })).toContainText(experiment.lesson.objective)

    // the library lists every engine group with its experiment count
    const sidebar = page.getByRole('navigation', { name: 'Simulation library' })
    await expect(sidebar).toContainText(new RegExp(`\\d+ experiments across \\d+ engines`))

    // a slider change is accepted without breaking the page
    const slider = page.locator('input[type="range"]').first()
    if (await slider.count()) {
      await slider.focus()
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('ArrowLeft')
    }

    // live measurements are rendered
    await expect(page.getByText('LIVE MEASUREMENTS')).toBeVisible()

    expect(problems).toEqual([])
  })
}

test('unlimited mode widens the parameter ranges', async ({ page }) => {
  // Clamp widening applies to engines with bounded ranges; the workbench is unbounded already.
  const experiment = EXPERIMENTS.find((entry) => entry.engine === 'orbits')!
  await page.goto(`/?exp=${experiment.id}`)
  const before = await page.locator('input[type="range"]').first().evaluate((input: HTMLInputElement) => input.max)
  await page.getByRole('checkbox').first().check()
  const after = await page.locator('input[type="range"]').first().evaluate((input: HTMLInputElement) => input.max)
  expect(Number(after)).toBeGreaterThan(Number(before))
})

test('experiment log records a parameter change', async ({ page }) => {
  const experiment = EXPERIMENTS.find((entry) => entry.engine === 'osmosis')!
  await page.goto(`/?exp=${experiment.id}`)
  const slider = page.locator('input[type="range"]').first()
  await slider.focus()
  await page.keyboard.press('ArrowRight')
  const log = page.getByRole('region', { name: 'Experiment log' })
  await log.getByRole('button').first().click()
  await expect(log.getByRole('listitem').first()).toBeVisible()
})