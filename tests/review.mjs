import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'

const target = process.env.URL || 'http://localhost:5173'
const dir = process.env.REVIEW_DIR || 'test-results/review'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})
const c = await browser.newContext({
  viewport: { width: 320, height: 568 },
  hasTouch: true,
  isMobile: true,
  reducedMotion: 'reduce',
})
const key = 'sprout.adventure'
const errors = []
const open = async () => {
  const p = await c.newPage()
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  p.setDefaultTimeout(6000)
  await p.goto(target)
  await p.evaluate(() => document.fonts.ready)
  return p
}
const tap = (p, id) =>
  p
    .locator('[data-action="' + id + '"]')
    .last()
    .tap()
const shot = (p, id) => p.screenshot({ path: dir + '/' + id + '.png' })
const read = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)

const sizes = [
  [320, 568],
  [360, 640],
  [375, 667],
  [390, 844],
  [430, 740],
  [430, 932],
  [500, 500],
  [540, 520],
  [540, 300],
  [568, 320],
  [640, 360],
  [667, 375],
  [844, 390],
  [700, 660],
  [768, 1024],
  [960, 1080],
  [1024, 768],
  [1024, 1280],
  [1280, 1024],
  [1366, 768],
  [1920, 1080],
]
const inspect = async (p, selectors) =>
  p.evaluate((s) => {
    const rect = (n) => {
      const a = n.getBoundingClientRect()
      return [a.left, a.top, a.width, a.height].map(Math.round)
    }
    const bounds = Object.fromEntries(s.map((k) => [k, rect(document.querySelector(k))]))
    const items = Array.from(document.querySelectorAll(s.join(',') + ',#app button'))
    const issues = []
    for (const n of items) {
      if (!n.getClientRects().length) continue
      const a = n.getBoundingClientRect()
      const id = n.dataset.action || n.id || n.className
      if (
        a.left < -1 ||
        a.top < -1 ||
        a.right > innerWidth + 1 ||
        a.bottom > innerHeight + 1 ||
        n.scrollWidth > n.clientWidth + 2
      )
        issues.push(['bounds', id, rect(n), n.scrollWidth - n.clientWidth])
      if (
        n.tagName === 'BUTTON' &&
        !n.contains(document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2))
      )
        issues.push(['blocked', id])
    }
    const overlap = (x, y) =>
      x[0] < y[0] + y[2] && y[0] < x[0] + x[2] && x[1] < y[1] + y[3] && y[1] < x[1] + x[3]
    for (const [a, b] of [
      ['.start', '.dock'],
      ['.mode', '.start'],
      ['.hero', '.friend'],
      ['.shortcuts', '.hero'],
      ['.profile', '.wallet'],
      ['#goal', '#progress'],
      ['#time', '[data-action=pause]'],
      ['.hud', '#board'],
      ['#board', '.controls'],
      ['.help', '.boost'],
    ]) {
      if (bounds[a] && bounds[b] && overlap(bounds[a], bounds[b])) issues.push(['overlap', a, b])
    }
    return { bounds, issues }
  }, selectors)

try {
  const p = await open(),
    other = await open()
  await tap(p, 'events')
  await tap(p, 'event:0')
  await tap(other, 'settings')
  await other.locator('[data-setting=mute]').check()
  assert.equal((await read(other)).coins, 1360)
  assert.deepEqual((await read(other)).claimed, ['dayGift'])
  await p.bringToFront()
  await tap(p, 'close')
  await tap(p, 'start')
  await p.waitForSelector('.choice')
  await shot(p, 'phone-skill')
  await p.keyboard.press('1')
  await p.keyboard.press('p')
  await shot(p, 'phone-pause')
  await other.bringToFront()
  await tap(other, 'close')
  await tap(other, 'pets')
  await tap(other, 'raise:0')
  await p.bringToFront()
  await tap(p, 'quit')
  await shot(p, 'short')
  const state = await read(p)
  assert.equal(state.petLevels[0], 2)
  assert.equal(state.coins, 1160)
  assert.equal(state.xp, 0)
  assert.deepEqual(state.daily, {})
  assert.equal(state.records.length, 1)
  assert.equal(state.settings.mute, true)
  await tap(p, 'home')
  await tap(p, 'pets')
  await other.bringToFront()
  await tap(other, 'raise:0')
  await p.bringToFront()
  await tap(p, 'raise:0')
  assert.equal((await read(p)).petLevels[0], 3)
  assert.equal((await read(p)).coins, 760)
  assert.match(await p.locator('#tip').innerText(), /核对升级价格/)
  await other.close()
  await tap(p, 'close')
  await tap(p, 'season')
  await tap(p, 'premium')
  assert.ok(await p.locator('[data-action=accept]').isDisabled())
  assert.match(await p.locator('.inside').innerText(), /UTC 到期/)
  assert.equal(await p.locator('#tip.show').count(), 0)
  await shot(p, 'price')
  await tap(p, 'cancel')
  await tap(p, 'close')
  await p.reload()
  await tap(p, 'characters')
  await tap(p, 'buy:skin:1')
  await tap(p, 'accept')
  assert.equal(await p.locator('#tip.show').innerText(), '兑换成功')
  assert.equal((await read(p)).coins, 380)
  await tap(p, 'close')
  await p.evaluate((k) => {
    const s = JSON.parse(localStorage.getItem(k))
    s.coins = 900
    localStorage.setItem(k, JSON.stringify(s))
  }, key)
  await p.reload()
  await p.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw Error('quota')
    }
  })
  await tap(p, 'pets')
  await tap(p, 'raise:0')
  assert.match(await p.locator('.saveNotice').innerText(), /保存失败/)
  assert.equal(await p.locator('#tip.show').count(), 0)
  assert.equal((await read(p)).petLevels[0], 3)
  await shot(p, 'failed')
  await p.reload()
  // Large values and a long nickname exercise the maximum home layout.
  Object.assign(state, {
    name: '小蛇冒险世界很精彩呀',
    coins: 99999,
    gems: 15999,
    stage: 729,
    stars: Array(730).fill(3),
    xp: 196000,
  })
  await p.evaluate(([k, s]) => localStorage.setItem(k, JSON.stringify(s)), [key, state])
  await p.reload()
  await p.evaluate(() => document.fonts.ready)
  const layouts = []
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height })
    const home = await inspect(p, [
      '.topbar',
      '.profile',
      '.wallet',
      '.settings',
      '.mode',
      '.shortcuts',
      '.hero',
      '.friend',
      '.start',
      '.dock',
    ])
    layouts.push({ width, height, home })
    if ([320, 390, 568, 1024, 1366].includes(width)) await shot(p, 'home-' + width + 'x' + height)
  }
  await p.setViewportSize({ width: 320, height: 568 })
  for (const id of ['season', 'tasks', 'events', 'modes', 'mode:adventure']) {
    await tap(p, id)
    assert.ok(await p.locator('.inside').evaluate((n) => n.scrollWidth <= n.clientWidth + 1), id)
    await shot(p, 'tiny-' + id.split(':').at(-1))
    if (id !== 'modes') await p.locator('.close').tap()
  }
  await p.locator('.close').tap()
  await tap(p, 'start')
  await p.waitForSelector('#hp .icon')
  await shot(p, 'game-320')
  const pauseColor = await p.locator('.i-pause path').evaluate((n) => getComputedStyle(n).stroke)
  assert.equal(pauseColor, 'rgb(104, 58, 31)')
  // Freeze only the visual fixture so gameplay updates cannot replace its labels.
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0
  })
  await p.waitForTimeout(80)
  await p.evaluate(() => {
    document.querySelector('#score').textContent = '1,234,567'
    document.querySelector('#length').textContent = '478'
    document.querySelector('#hp').dataset.hp = '6'
    document.querySelector('#hp').innerHTML = document.querySelector('#hp .icon').outerHTML.repeat(6)
    document.querySelector('#time').textContent = '30:18'
    document.querySelector('#goal').textContent = 'D365·2 召唤齿轮暴君 击败 10/10 或 80秒'
    document.querySelector('#notice').textContent = '目标完成 · 接下来穿越星门并开启 3 个宝箱'
    document.querySelector('#instruction').textContent = ''
    document.querySelector('#skills').innerHTML =
      '<span class="learned"><span class="emblem type0">★</span><small>3</small></span>'.repeat(32)
    document.querySelector('#progress').firstChild.nodeValue = 'Lv.98'
    document.querySelector('#progress span').textContent = '245 / 246'
  })
  for (const row of layouts) {
    const { width, height } = row
    await p.setViewportSize({ width, height })
    row.battle = await inspect(p, [
      '.hud',
      '.points',
      '.size',
      '#hp',
      '#time',
      '#goal',
      '#progress',
      '#progress .meter',
      '[data-action=pause]',
      '#board',
      '.controls',
      '.help',
      '.banner',
      '.boost',
    ])
    if ([320, 390, 568, 844, 960].includes(width)) await shot(p, 'long-' + width)
  }
  await writeFile(dir + '/layouts.json', JSON.stringify(layouts, null, 2))
  const issues = layouts.flatMap(({ width, height, home, battle }) =>
    [...home.issues, ...battle.issues].map((i) => [width, height, ...i]),
  )
  await p.setViewportSize({ width: 320, height: 568 })
  await tap(p, 'pause')
  assert.equal(await p.locator('h2').innerText(), '暂停中')
  assert.deepEqual(errors, [])
  assert.deepEqual(issues, [])
  console.log(
    'Multi-tab settlement, quota failure, short quit and ' + layouts.length + ' home / HUD layouts OK',
  )
} finally {
  await browser.close()
}
