import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})
const p = await browser.newPage({ offline: true, viewport: { width: 1440, height: 900 } })
await mkdir('test-results', { recursive: true })
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('request', (r) => {
  if (r.url().startsWith('http')) errors.push(r.url())
})
p.setDefaultTimeout(6000)
try {
  await p.goto(pathToFileURL(process.env.GAME_FILE || 'dist/snake-adventure.html').href)
  await p.evaluate(() => document.fonts.ready)
  await p.screenshot({ path: 'test-results/offline.png' })
  await p.locator('.start').click()
  await p.waitForSelector('.choice')
  await p.keyboard.press('2')
  await p.waitForTimeout(350)
  await p.keyboard.press('Escape')
  await p.locator('[data-action=quit]').click()
  await p.locator('[data-action=home]').last().click()
  await p.reload()
  assert.ok(await p.locator('.start').isVisible())
  assert.equal(
    await p.evaluate(() => JSON.parse(localStorage.getItem('sprout.adventure')).records.length),
    1,
  )
  assert.deepEqual(errors, [])
  console.log('Offline HTML reload, upgrade and saved record OK. No external requests.')
} finally {
  await browser.close()
}
