import { expect, Page, test } from '@playwright/test'

const pages = [
  { name: 'home', path: '/', screenshot: true },
  { name: 'parts-list', path: '/search', screenshot: true },
  { name: 'product', path: '/product/part-1', screenshot: true },
  { name: 'cart', path: '/cart', screenshot: true },
  { name: 'checkout', path: '/checkout', screenshot: true },
  { name: 'garage', path: '/garage', screenshot: false },
]

const widths = [360, 390, 768, 1024, 1280]
const screenshotWidths = [390, 768, 1280]

/** Elements that stick out of the page sideways, or whose own text does not fit inside them. */
function findOverflow(page: Page) {
  return page.evaluate(() => {
    const problems: string[] = []
    const viewport = document.documentElement.clientWidth
    if (document.documentElement.scrollWidth > viewport) problems.push(`page is ${document.documentElement.scrollWidth} px wide`)
    document.querySelectorAll<HTMLElement>('body *').forEach((el) => {
      const box = el.getBoundingClientRect()
      if (box.width === 0 || el.closest('nextjs-portal')) return
      const name = `<${el.tagName.toLowerCase()}> "${(el.textContent ?? '').trim().slice(0, 40)}"`
      if (box.right > viewport + 1 || box.left < -1) problems.push(`outside the page: ${name}`)
      if (el instanceof HTMLElement && el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1) problems.push(`clipped: ${name}`)
    })
    return problems
  })
}

/** From md up: visible text under 14 px and links or buttons under 44 px high. */
function findTooSmall(page: Page) {
  return page.evaluate(() => {
    const problems: string[] = []
    document.querySelectorAll<HTMLElement>('body *').forEach((el) => {
      const box = el.getBoundingClientRect()
      if (box.width === 0 || el.closest('nextjs-portal')) return
      const ownText = Array.from(el.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim())
      if (ownText && parseFloat(getComputedStyle(el).fontSize) < 14) problems.push(`small text: ${el.textContent}`)
      // Part names link to the same page as the full-size View Details button below them.
      const isCardTitle = el.matches('a.font-barlow')
      if (el.matches('a, button') && !isCardTitle && box.height < 43.5) problems.push(`small target: ${el.textContent}`)
    })
    return problems
  })
}

for (const width of widths) {
  for (const { name, path, screenshot } of pages) {
    test(`${name} at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: width < 768 ? 844 : 900 })
      await page.goto(path)
      await page.evaluate(() => document.fonts.ready)

      expect(await findOverflow(page)).toEqual([])
      if (width >= 768) expect(await findTooSmall(page)).toEqual([])

      await expect(page.getByRole('contentinfo')).toBeVisible()
      await expect(page.getByRole('search')).toBeVisible({ visible: width >= 768 })
      await expect(page.locator('h1:visible')).toHaveCount(1)
      const bottomNav = page.getByRole('navigation', { name: 'Bottom Navigation' })
      if (width >= 768) await expect(bottomNav).toBeHidden()

      // Scrolled to the end, a fixed bar must not cover the footer.
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
      const covered = await page.evaluate(() => {
        const footer = document.querySelector('footer')!.getBoundingClientRect()
        return Array.from(document.querySelectorAll<HTMLElement>('[data-sticky-bar], [data-bottom-nav]')).some(
          (bar) => bar.offsetHeight > 0 && bar.getBoundingClientRect().top < footer.bottom - 1
        )
      })
      expect(covered).toBe(false)
      await page.evaluate(() => window.scrollTo(0, 0))

      if (screenshot && screenshotWidths.includes(width)) {
        // A full-page shot draws fixed bars in the middle of the page, so pin them to its end instead.
        await page.addStyleTag({
          content: `nextjs-portal { display: none }
            body { position: relative }
            [data-sticky-bar], [data-bottom-nav] { position: absolute !important }`,
        })
        await page.screenshot({ path: `docs/design/responsive/${name}-${width}.png`, fullPage: true })
      }
    })
  }
}
