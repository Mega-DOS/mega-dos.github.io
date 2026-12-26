// Exercise browser behavior against the same static files that Pages receives.
// Mega-DOS contributors and OpenAI Codex.
import assert from 'node:assert/strict'
import { preview } from 'astro'
import { chromium } from 'playwright-core'

const server = await preview({ server: { host: '127.0.0.1', port: 4327 } })
const baseURL = 'http://127.0.0.1:' + server.port
let browser
try {
  browser = await chromium.launch({ headless: true })
  const page = await browser.newPage({ baseURL })
  page.setDefaultTimeout(5500)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (response) => {
    if (!response.ok() && response.status() >= 400) errors.push(response.url())
  })
  for (const path of [
    '/',
    '/blog/',
    '/blog/but-why-tho/',
    '/blog/topics/',
    '/blog/topics/stage-0/',
    '/blog/tags/',
    '/feeds/',
    '/docs/',
    '/docs/quick-start/',
    '/docs/display/',
    '/docs/arm-checkpoint/',
    '/docs/stage-0/',
    '/docs/inspect-the-boot-image/',
    '/docs/compare-ovmf/',
    '/docs/copy-and-count/',
    '/docs/commands/',
    '/docs/host-controls/',
    '/design/',
    '/design/specs/01/',
  ]) {
    await page.goto(path)
    await page.evaluate(() => document.fonts.ready)
    for (const width of [320, 390, 768, 862, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      const issues = await page.evaluate(() => {
        const problems = []
        if (document.documentElement.scrollWidth > innerWidth) problems.push('horizontal overflow')
        for (const a of document.querySelectorAll(
          'a.topic,.tags a,.archive-index a,.feed-links a',
        )) {
          a.scrollIntoView({ block: 'center' })
          const r = a.getBoundingClientRect()
          if (a.matches('a.topic') && r.right < a.parentElement.getBoundingClientRect().right - 1) {
            const text = document.createRange()
            text.selectNodeContents(a)
            // A single glyph box can be taller than the line height on Linux.
            const lines = new Set(
              [...text.getClientRects()]
                .filter((box) => box.width)
                .map((box) => Math.round(box.top)),
            )
            if (lines.size > 1) problems.push('Wrapped topic ' + a.textContent.trim())
          }
          if (!a.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)))
            problems.push(a.href)
        }
        return problems
      })
      assert.deepEqual(issues, [], path + ' at ' + width + ': ' + issues.join(', '))
    }
  }
  await page.keyboard.press('/')
  const box = page.getByRole('searchbox')
  await box.fill('#personal computing')
  await page.locator('dialog a[href="/blog/but-why-tho/"]').click()
  await page.waitForURL('**/blog/but-why-tho/')
  assert(await page.locator('.post-hero').evaluate((img) => img.complete && img.naturalWidth > 0))
  await page.keyboard.press('/')
  await box.fill('monitor commands')
  await box.press('Enter')
  await page.waitForURL('**/docs/commands/')
  const plain = await browser.newPage({
    baseURL,
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  })
  await plain.goto('/docs/compare-ovmf/')
  const sizes = await plain
    .locator('.prose img')
    .evaluateAll((images) => images.map((img) => [img.naturalWidth, img.naturalHeight]))
  assert.deepEqual(sizes, [
    [1280, 800],
    [800, 600],
  ])
  await plain.locator('a[href="/docs/commands/#status"]').first().click()
  await plain.waitForURL('**/docs/commands/#status')
  await plain.goto('/blog/')
  await plain.locator('a.topic[href="/blog/topics/the-meta/"]').first().click()
  await plain.waitForURL('**/blog/topics/the-meta/')
  await plain.locator('a[href="/blog/tags/self-hosting/"]').first().click()
  await plain.waitForURL('**/blog/tags/self-hosting/')
  await plain.locator('.feed-links a').first().press('Enter')
  await plain.waitForURL('**/blog/tags/self-hosting/feed.xml')
  assert.deepEqual(errors, [])
  console.log('Browser layouts, archive navigation, feeds, hero and keyboard search passed.')
} finally {
  await browser?.close()
  await server.stop()
}
