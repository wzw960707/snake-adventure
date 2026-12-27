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
const p = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  hasTouch: true,
  isMobile: true,
  reducedMotion: 'reduce',
})
p.setDefaultTimeout(4000)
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
const btn = (id) => p.locator('[data-action="' + id + '"]').last()
const tap = async (id) => {
  await btn(id).tap()
  await p.waitForTimeout(55)
}
const shot = async (name) => {
  await p.screenshot({ path: 'test-results/mobile-' + name + '.png' })
}
const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('sprout.adventure')))
const check = async (label) => {
  const issues = await p.evaluate(() => {
    const items = [
      ...document.querySelectorAll(
        '#overlay:not(:empty) .inside,#overlay button,body:not(:has(.panel)) .topbar,body:not(:has(.panel)) .home button, .hud,.controls, .battle',
      ),
    ]
    return items
      .filter(
        (n) =>
          n.scrollWidth > n.clientWidth + 4 ||
          n.getBoundingClientRect().x < -4 ||
          n.getBoundingClientRect().right > innerWidth + 4,
      )
      .map((n) => [n.className, n.getAttribute('data-action'), n.scrollWidth - n.clientWidth])
  })
  if (issues.length) errors.push([label, issues.slice(0, 6)])
}
try {
  await p.goto(url)
  await p.evaluate(() => document.fonts.ready)
  await shot('home')
  for (const [width, height] of [
    [320, 568],
    [360, 740],
    [375, 812],
    [393, 852],
    [640, 360],
    [844, 390],
    [768, 1024],
    [1280, 800],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height })
    await check(width)
    const blocked = await p.evaluate(() =>
      [...document.querySelectorAll('.home button')]
        .filter((n) => {
          const r = n.getBoundingClientRect()
          return !n.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        })
        .map((n) => n.dataset.action),
    )
    if (blocked.length) errors.push([width, blocked])
  }
  await tap('events')
  await tap('event:0')
  assert.equal((await save()).coins, 1360)
  assert.equal(await btn('event:0').isDisabled(), true)
  await tap('close')
  await tap('characters')
  await check('characters')
  await shot('characters')
  await tap('buy:skin:1')
  await tap('cancel')
  assert.equal((await save()).coins, 1360)
  await tap('buy:skin:1')
  await tap('accept')
  assert.equal((await save()).outfit.skin, 1)
  await tap('dress')
  await tap('wear:hat:1')
  await tap('accept')
  assert.equal((await save()).outfit.hat, 1)
  await p.keyboard.press('Escape')
  await tap('close')
  await tap('pets')
  await tap('raise:0')
  assert.equal((await save()).petLevels[0], 2)
  await tap('close')
  for (const [id, n] of [
    ['season', 0],
    ['rank', 5],
    ['tasks', 3],
    ['shop', 3],
    ['talents', 3],
    ['book', 6],
    ['settings', 0],
    ['profile', 0],
  ]) {
    await tap(id)
    await check(id)
    for (let i = 0; i < n; i++) {
      await tap('tab:' + i)
      await check(id + i)
    }
    assert.equal(await p.locator('[role=dialog]').count(), 1)
    await tap('close')
  }
  await tap('modes')
  await tap('mode:adventure')
  await check('stages')
  await shot('levels')
  await tap('world:1')
  assert.equal(await btn('stage:4').isDisabled(), true)
  await tap('world:0')
  await tap('stage:0')
  await tap('start')
  await p.waitForTimeout(220)
  await check('battle')
  await shot('battle')
  const session = await p.context().newCDPSession(p)
  const touch = async (type, points) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map(([x, y], id) => ({ x, y, id })),
    })
  await touch('touchStart', [[150, 430]])
  await touch('touchMove', [[150, 345]])
  assert.equal(await p.locator('#stick').isVisible(), true)
  const boost = await btn('boost').boundingBox(),
    point = [boost.x + boost.width / 2, boost.y + boost.height / 2]
  await touch('touchStart', [[150, 345], point])
  await p.waitForTimeout(320)
  assert.ok(await p.locator('.boost i').evaluate((n) => parseFloat(n.style.width) < 100))
  await touch('touchEnd', [])
  await tap('pause')
  await tap('settings')
  await p.locator('[data-setting="mute"]').check()
  await tap('close')
  await tap('resume')
  await p.setViewportSize({ width: 844, height: 390 })
  await p.waitForTimeout(150)
  await check('landscape')
  await tap('pause')
  await tap('quit')
  await check('result')
  await tap('home')
  await p.reload()
  assert.equal((await save()).settings.mute, true)
  assert.equal((await save()).outfit.hat, 1)
  console.log('verified mobile flows, errors', JSON.stringify(errors))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
