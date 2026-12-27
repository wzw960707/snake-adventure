// Development-server integration run. Reuse the balancing pilot in a fresh
// browser context, accelerating fixed simulation steps but keeping the UI loop.
import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const dir = process.env.REVIEW_DIR || 'test-results/review'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const tap = (id) =>
    p
      .locator('[data-action="' + id + '"]')
      .last()
      .tap()
  const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('sprout.adventure')))
  const shot = (id) => p.screenshot({ path: dir + '/' + id + '.png' })
  await p.clock.setFixedTime(new Date(418 * 2 ** 32 + 20462))
  await p.goto(process.env.URL || 'http://localhost:5173')
  await p.evaluate(() => document.fonts.ready)
  await p.evaluate(async () => {
    const { GameEngine } = await import('/src/engine/GameEngine.ts')
    const { steer, pick } = await import('/tests/pilot.ts')
    const tick = GameEngine.prototype.tick
    let n = 0
    GameEngine.prototype.tick = function () {
      for (let j = 0; j < (this.options.stage === 0 ? 12 : 1) && this.status === 'playing'; j++) {
        if (n++ % 10 === 0) steer(this)
        tick.call(this)
      }
      window.journey = {
        phase: this.levels.phase,
        time: this.time,
        status: this.status,
        choice: pick(this),
        count: this.count,
        score: this.score,
      }
    }
  })
  await tap('start')
  const phases = [],
    cards = []
  for (let i = 0; i < 65; i++) {
    await p.waitForFunction(
      (last) =>
        window.journey &&
        (window.journey.phase !== last ||
          window.journey.status === 'ended' ||
          document.querySelector('.choice')),
      phases.at(-1),
      { timeout: 12000 },
    )
    const data = await p.evaluate(() => window.journey)
    if (data.phase !== phases.at(-1)) {
      phases.push(data.phase)
      await shot('phase-' + data.phase)
    }
    if (data.status === 'ended') break
    if (data.status === 'choosing') {
      cards.push(await p.locator('.choice h3').nth(data.choice).innerText())
      await p.keyboard.press(String(data.choice + 1))
    }
  }
  await p.waitForSelector('.results', { timeout: 5000 })
  await shot('win')
  const state = await read(),
    data = await p.evaluate(() => window.journey)
  console.log(
    'journey',
    JSON.stringify({
      phases,
      cards: cards.length,
      stars: state.stars[0],
      xp: state.xp,
      coins: state.coins,
      food: data.count,
      score: data.score,
      seconds: Math.floor(data.time),
    }),
  )
  assert.deepEqual(phases, [0, 1, 2])
  assert.ok(state.stars[0] >= 1)
  assert.equal(state.stats.adventureWins, 1)
  assert.equal(state.daily.food, data.count)
  assert.equal(state.records.length, 1)
  assert.equal(state.records[0].score, data.score)
  assert.equal(state.stats.picks, cards.length)
  assert.ok(state.xp >= 90 && state.coins > 1280)
  await tap('next')
  await p.waitForFunction(() => document.querySelector('#goal')?.textContent.includes('1-2'))
  await tap('pause')
  await tap('quit')
  await tap('home')
  await p.reload()
  const after = await read()
  assert.equal(after.stage, 1)
  assert.deepEqual(after.stars, state.stars)
  assert.equal(after.coins, state.coins)
  await tap('tasks')
  await tap('claim:3')
  const claimed = await read()
  assert.equal(claimed.coins, state.coins + 140)
  assert.equal(claimed.gems, state.gems + 2)
  assert.equal(claimed.seasonXp, 40)
  assert.ok(await p.locator('[data-action="claim:3"]').isDisabled())
  assert.deepEqual(errors, [])
  console.log('First win, next stage, persistence and single task claim OK')
} finally {
  await browser.close()
}
