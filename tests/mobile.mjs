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
const phones = [
  [320, 568],
  [430, 932],
  [568, 320],
  [640, 360],
  [844, 390],
  [390, 844],
]
const check = async (label) => {
  const issues = await p.evaluate(() => {
    const panel = document.querySelector('.panel')
    const root = panel || document.querySelector('#app')
    const problems = []
    for (const n of root.querySelectorAll(
      'button,input,.inside,.grid,.card,.tabs,.row,.topbar,.hud,.controls,.battle,.banner,#progress,.meter',
    )) {
      const r = n.getBoundingClientRect()
      if (!n.getClientRects().length) continue
      const id = n.dataset.action || n.id || n.className || n.tagName
      if (r.left < -1 || r.right > innerWidth + 1 || n.scrollWidth > n.clientWidth + 1)
        problems.push(['overflow', id, r.left, r.right, n.scrollWidth - n.clientWidth])
      if (n.matches('button,input') && (r.width < 44 || r.height < 44))
        problems.push(['target', id, r.width, r.height])
      if (!n.closest('.inside') && (r.top < -1 || r.bottom > innerHeight + 1))
        problems.push(['clipped', id, r.top, r.bottom])
    }
    if (panel) {
      const inside = panel.querySelector('.inside')
      const end = inside.scrollHeight - inside.clientHeight
      if (panel.matches('.upgrade')) {
        if (end > 1) problems.push(['skill cards require scrolling', end])
        for (const button of panel.querySelectorAll('button')) {
          const r = button.getBoundingClientRect()
          if (!button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)))
            problems.push(['blocked', button.dataset.action])
        }
      }
      if (end > 1) {
        const before = inside.scrollTop
        inside.scrollTop = end
        if (!/auto|scroll/.test(getComputedStyle(inside).overflowY) || inside.scrollTop < end - 1)
          problems.push(['unreachable end', inside.scrollTop, end])
        inside.scrollTop = before
      }
    }
    return problems
  })
  if (issues.length) errors.push([label, p.viewportSize(), issues.slice(0, 6)])
}
const checkPhones = async (label) => {
  for (const [width, height] of phones) {
    await p.setViewportSize({ width, height })
    await check(label)
  }
}
// Rotate behind the pause panel to keep the initial forest and guide stable.
const checkBoard = async () => {
  for (const [width, height] of phones) {
    await p.setViewportSize({ width, height })
    await p.waitForFunction(() => {
      const c = document.querySelector('#board')
      return c.width === c.clientWidth * 2 && c.height === c.clientHeight * 2
    })
    const metrics = await p.evaluate(() => {
      const board = document.querySelector('#board')
      const field = board.getBoundingClientRect()
      const banner = document.querySelector('.banner')
      const hint = banner.getBoundingClientRect()
      const space = parseFloat(getComputedStyle(banner).getPropertyValue('--map-space'))
      const { width: w, height: h } = board
      const ctx = board.getContext('2d')
      const pixels = ctx.getImageData(0, 0, w, h).data
      // Sample both ends of the longer axis. A missing frame or repeated red
      // pulse on unpainted pixels cannot pass the forest colour check.
      let green = 0
      for (let j = 1; j <= 20; j++) {
        for (const side of [0.01, 0.99]) {
          const pos = j / 21
          const x = Math.floor(w * (h > w ? pos : side))
          const y = Math.floor(h * (h > w ? side : pos))
          const i = 4 * (y * w + x)
          if (pixels[i + 1] > pixels[i] && pixels[i + 1] > pixels[i + 2]) green++
        }
      }
      return {
        green,
        height: field.height,
        mapSpace: space,
        clear: hint.width > 0 && hint.left >= field.left && hint.right <= field.right - space + 1,
        background: getComputedStyle(banner).backgroundColor,
      }
    })
    assert.ok(metrics.green >= 30, JSON.stringify({ width, height, metrics }))
    assert.ok(metrics.height >= height * 0.6, 'board squeezed at ' + width)
    assert.ok(metrics.mapSpace >= 70 && metrics.mapSpace <= 112 && metrics.clear, 'minimap at ' + width)
    assert.notEqual(metrics.background, 'rgba(0, 0, 0, 0)')
  }
}
try {
  await p.goto(url)
  await p.evaluate(() => document.fonts.ready)
  await shot('home')
  for (const [width, height] of [
    [360, 740],
    [375, 812],
    [393, 852],
    [768, 1024],
    [1280, 800],
    ...phones,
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
  await checkPhones('characters')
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
    await checkPhones(id)
    for (let i = 0; i < n; i++) {
      await tap('tab:' + i)
      await checkPhones(id + i)
    }
    assert.equal(await p.locator('[role=dialog]').count(), 1)
    await tap('close')
  }
  await tap('modes')
  await checkPhones('modes')
  await tap('mode:adventure')
  await checkPhones('stages')
  await shot('levels')
  await tap('world:1')
  // The second chapter starts at level 123 (zero-based stage 122).
  assert.equal(await btn('stage:122').isDisabled(), true)
  await checkPhones('chapter 2')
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
  await checkBoard()
  await checkPhones('pause')
  await tap('settings')
  await p.locator('[data-setting="mute"]').check()
  await tap('close')
  await tap('resume')
  await p.setViewportSize({ width: 844, height: 390 })
  await p.waitForTimeout(150)
  await check('landscape')
  await tap('pause')
  await tap('quit')
  await checkPhones('result')
  await tap('home')
  await p.reload()
  assert.equal((await save()).settings.mute, true)
  assert.equal((await save()).outfit.hat, 1)
  await tap('start')
  await p.waitForSelector('.choice', { timeout: 8000 })
  assert.equal(await p.locator('.choice').count(), 3)
  await checkPhones('skill cards')
  const before = await p.locator('.choice h3').allTextContents()
  await tap('reroll')
  const after = await p.locator('.choice h3').allTextContents()
  assert.equal(new Set([...before, ...after]).size, 6)
  assert.match(await btn('reroll').textContent(), /免费剩余 1 次/)
  await checkPhones('rerolled skill cards')
  await p.waitForTimeout(200)
  await tap('pick:0')
  await p.waitForSelector('#skills .learned')
  assert.equal(await p.locator('#skills .learned').first().getAttribute('title'), after[0] + ' Lv.1')
  console.log('verified mobile flows, errors', JSON.stringify(errors))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
