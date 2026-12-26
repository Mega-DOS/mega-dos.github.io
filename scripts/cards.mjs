// Typeset static PNG cards from the site's own artwork and fonts.
// Mega-DOS contributors and OpenAI Codex. Invoked by check.mjs --cards.
import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'

export async function renderCards(cards, hostname) {
  await mkdir('dist/assets/cards', { recursive: true })
  const browser = await chromium.launch({ headless: true })
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
    await page.goto(new URL('card.html', import.meta.url).href)
    await page.evaluate(async (hostname) => {
      document.querySelector('.url span').textContent = hostname
      await document.fonts.ready
      await Promise.all([...document.querySelectorAll('img[src]')].map((image) => image.decode()))
      const background = new Image()
      background.src = '../dist/assets/workstation.webp'
      await background.decode()
    }, hostname)
    for (const card of cards) {
      await page.evaluate(async ({ title, label, home, artwork, hero }) => {
        document.body.classList.toggle('front', home)
        document.body.classList.toggle('illustrated', Boolean(artwork) && !hero)
        document.body.classList.toggle('cover', hero)
        document.querySelector('figure').hidden = !artwork
        if (artwork) {
          const image = document.querySelector('figure img')
          image.src = '../dist' + artwork
          await image.decode()
        }
        document.querySelector('.logo').hidden = home
        document.querySelector('.home-title').hidden = !home
        document.querySelector('strong').textContent = label
        const heading = document.querySelector('h1')
        heading.textContent = title
        heading.style.fontSize = ''
        await document.fonts.ready
        let size = parseFloat(getComputedStyle(heading).fontSize)
        while (heading.offsetHeight > 270 && size > 28) {
          heading.style.fontSize = (size -= 2) + 'px'
        }
        if (heading.offsetHeight > 270 || heading.scrollWidth > heading.clientWidth) {
          throw new Error('Title does not fit: ' + title)
        }
      }, card)
      const png = await page.screenshot({ path: card.path })
      if (
        png.length > 5 * 1024 * 1024 ||
        png.readUInt32BE(16) !== 1200 ||
        png.readUInt32BE(20) !== 630
      ) {
        throw new Error('Unexpected card size: ' + card.path)
      }
    }
    console.log('Rendered ' + cards.length + ' social previews.')
  } finally {
    await browser.close()
  }
}
