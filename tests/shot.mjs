import { chromium } from 'playwright-core'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})
const page = await browser.newPage()
page.on('pageerror', (e) => console.log(e.message))
page.on('console', (m) => m.type() === 'error' && console.log(m.text()))
await page.goto(process.env.URL || 'http://localhost:5173')
await page.evaluate(() => document.fonts.ready)
for (const arg of process.argv.slice(2)) {
  if (arg.startsWith('@'))
    await page
      .locator('[data-action="' + arg.slice(1) + '"]')
      .first()
      .click({ timeout: 2500 })
  else if (arg.startsWith('#')) await page.waitForTimeout(Number(arg.slice(1)))
  else if (arg.startsWith('!')) await page.keyboard.press(arg.slice(1))
  else {
    const [file, w, h] = arg.split(',')
    if (w) await page.setViewportSize({ width: Number(w), height: Number(h) })
    await page.waitForTimeout(300)
    await page.screenshot({ path: '/tmp/' + file + '.png' })
  }
}
await browser.close()
