import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } })
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.setDefaultTimeout(4000)
const c = await p.context().newCDPSession(p)
await c.send('Performance.enable')
await p.addInitScript(() => {
  window.testAudio = []
  const Audio = window.AudioContext
  window.AudioContext = class extends Audio {
    constructor(...a) {
      super(...a)
      window.testAudio.push(this)
    }
  }
})
try {
  await p.goto(process.env.URL || 'http://localhost:5173')
  await p.evaluate(() => document.fonts.ready)
  const metrics = async () => {
    await c.send('HeapProfiler.collectGarbage')
    const { metrics } = await c.send('Performance.getMetrics')
    return Object.fromEntries(
      metrics
        .filter((m) => ['JSHeapUsedSize', 'Nodes', 'JSEventListeners', 'Documents'].includes(m.name))
        .map((m) => [m.name, m.value]),
    )
  }
  async function cycles(count) {
    for (let i = 0; i < count; i++) {
      await p.evaluate(async () => {
        const hit = (id) => document.querySelector('[data-action="' + id + '"]').click()
        hit('start')
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
        hit('pause')
        hit('quit')
        hit('home')
      })
    }
    await p.waitForTimeout(850)
    return metrics()
  }
  await p.locator('[data-action=settings]').click()
  await p.locator('.close').click()
  const before = await cycles(6),
    after = await cycles(24)
  console.log({ before, after })
  assert.ok(after.JSEventListeners <= before.JSEventListeners + 2)
  assert.ok(after.Nodes < before.Nodes * 1.18)
  assert.ok(after.JSHeapUsedSize < before.JSHeapUsedSize + 3000000)
  assert.equal(await p.evaluate(() => window.testAudio.length), 1)
  await p.locator('.start').click()
  const frames = await p.evaluate(async () => {
    const timestamps = []
    for (let i = 0; i < 75; i++) timestamps.push(await new Promise((r) => requestAnimationFrame(r)))
    const ms = timestamps
      .slice(1)
      .map((x, i) => x - timestamps[i])
      .sort((a, b) => a - b)
    const canvas = document.querySelector('#board')
    const ctx = canvas.getContext('2d')
    const pixel = ctx.getImageData(0, 0, canvas.width, canvas.height).data
    let eye = 0,
      red = 0
    for (let i = 0; i < pixel.length; i += 4) {
      if (pixel[i] < 48 && pixel[i + 1] < 40 && pixel[i + 2] < 40) eye++
      if (pixel[i] > 215 && pixel[i + 1] < 98) red++
    }
    return { p50: ms[37], p95: ms[70], eye, red, ctx: window.testAudio[0].state }
  })
  console.log('battle frames (ms), dark and red pixels, audio', frames)
  assert.ok(frames.eye > 15 && frames.red > 80)
  assert.equal(frames.ctx, 'running')
  if (await p.locator('.choice').count()) await p.keyboard.press('1')
  await p.keyboard.press('Escape')
  await p.locator('[data-action=quit]').click()
  await p.locator('[data-action=home]').last().click()
  const state = await p.evaluate(() => JSON.parse(localStorage.getItem('sprout.adventure')))
  state.xp = 3600
  state.stars = Array(24).fill(3)
  await p.evaluate((s) => localStorage.setItem('sprout.adventure', JSON.stringify(s)), state)
  await p.reload()
  for (const id of ['endless', 'arena', 'survival', 'daily', 'adventure']) {
    await p.locator('.mode').click()
    await p.locator('[data-action="mode:' + id + '"]').click()
    if (id === 'adventure') await p.locator('[data-action="stage:3"]').click()
    await p.locator('.start').click()
    await p.waitForTimeout(270)
    const rect = await p.locator('#board').boundingBox()
    await p.mouse.move(rect.x + rect.width * 0.76, rect.y + rect.height * 0.13)
    await p.mouse.down()
    await p.waitForTimeout(160)
    await p.mouse.up()
    await p.locator('[data-action=pause]').click()
    await p.locator('[data-action=quit]').click()
    await p.locator('[data-action=home]').last().click()
  }
  console.log('all five modes and pointer input OK')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
