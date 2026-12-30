import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})
const url = process.env.URL || 'http://localhost:5173'
const errors = []
await mkdir('test-results', { recursive: true })
const open = async (width = 1366, height = 768, touch = false) => {
  const p = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch })
  p.setDefaultTimeout(4500)
  p.on('pageerror', (e) => {
    console.log(e.message)
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text())
      errors.push(m.text())
    }
  })
  await p.goto(url)
  await p.evaluate(() => document.fonts.ready)
  return p
}
const button = (p, id) => p.locator('[data-action="' + id + '"]').last()
const click = (p, id) => button(p, id).click()
const shot = (p, name) => p.screenshot({ path: 'test-results/' + name + '.png' })
const save = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('sprout.adventure')))
try {
  const p = await open()
  await shot(p, 'home')
  await click(p, 'start')
  await p.waitForTimeout(660)
  await shot(p, 'battle')
  await p.waitForSelector('.choice', { timeout: 8000 })
  await shot(p, 'level')
  const cards = () => p.locator('.choice h3').allTextContents()
  const reroll = button(p, 'reroll')
  const first = await cards()
  assert.match(await reroll.textContent(), /免费剩余 2 次/)
  await p.keyboard.down('r')
  await p.keyboard.down('r') // auto-repeat must not spend the second reroll
  await p.keyboard.up('r')
  const second = await cards()
  assert.match(await reroll.textContent(), /免费剩余 1 次/)
  await p.keyboard.press('Escape')
  await p.keyboard.press('r')
  await click(p, 'resume')
  assert.deepEqual(await cards(), second)
  await reroll.click()
  const third = await cards()
  assert.equal(new Set([...first, ...second, ...third]).size, 9)
  assert.match(await reroll.textContent(), /免费剩余 0 次/)
  assert.ok(await reroll.isDisabled())
  await p.keyboard.press('r')
  assert.deepEqual(await cards(), third)
  await p.keyboard.press('1')
  await p.waitForSelector('#skills .learned')
  assert.equal(await p.locator('#skills .learned').first().getAttribute('title'), third[0] + ' Lv.1')
  await p.keyboard.press('ArrowUp')
  await p.waitForTimeout(180)
  await p.keyboard.press('Escape')
  const t = await p.locator('#time').innerText()
  await p.waitForTimeout(1100)
  assert.equal(await p.locator('#time').innerText(), t)
  await click(p, 'resume')
  await p.waitForTimeout(180)
  await p.evaluate(() => window.dispatchEvent(new Event('blur')))
  assert.equal(await p.locator('h2').innerText(), '暂停中')
  await click(p, 'resume')
  for (let i = 0; i < 122; i++) {
    await p.waitForTimeout(400)
    if (await p.locator('.choice').count()) {
      const names = await p.locator('.choice h3').allTextContents()
      const j = names.findIndex((s) => !['护盾', '生命恢复', '活力之心', '复活', '闪避'].includes(s))
      await p.keyboard.press(String(Math.max(j, 0) + 1))
    }
    if (await p.locator('.results').count()) break
  }
  assert.ok(await p.locator('.results').count(), 'idle snake reaches natural game over')
  await shot(p, 'result')
  assert.equal((await save(p)).records.length, 1)
  console.log('natural defeat', (await save(p)).records[0])
  await click(p, 'retry')
  await p.waitForTimeout(850)
  await click(p, 'pause')
  await click(p, 'quit')
  await click(p, 'home')
  await p.reload()
  assert.equal((await save(p)).records.length, 2)
  console.log('restart, settlement and reload OK')
  await p.close()
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
