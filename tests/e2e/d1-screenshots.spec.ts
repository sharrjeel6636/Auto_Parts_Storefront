import { test, expect } from '@playwright/test'

const frames = [
  { name: 'Product / Fits', index: 0 },
  { name: 'Product / Does not fit', index: 1 },
  { name: 'Product / Confirm fit', index: 2 },
  { name: 'Product / Select your car', index: 3 },
  { name: 'Sheet / Select your car', index: 4 },
  { name: 'Sheet / Change car', index: 5 },
  { name: 'Parts list / Card states', index: 6 },
]

const frameNames = [
  'product-fits',
  'product-does-not-fit',
  'product-confirm-fit',
  'product-select-car',
  'sheet-select-car',
  'sheet-change-car',
  'parts-list-card-states',
]

test.describe('D1 Fit States Screenshots', () => {
  test.beforeEach(async ({ page }) => {
    // Set viewport to 390px width with device scale factor 2
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/dev/design/d1')
    await page.waitForLoadState('networkidle')
    // Wait for all frames to be visible
    await page.waitForSelector('text=D1 Fit States Preview')
    // Wait for fonts to load
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(500)
  })

  frames.forEach((frame, frameIndex) => {
    test(`screenshot: ${frame.name}`, async ({ page }) => {
      // Find the scroll container
      const scrollContainer = page.locator('.snap-x')
      await expect(scrollContainer).toBeVisible()

      // Find the frame container by its caption text
      const caption = page.locator(`p.font-mono:has-text("${frame.name}")`)
      await expect(caption).toBeVisible()

      // Get the frame container (parent of caption)
      const frameContainer = caption.locator('..')
      await expect(frameContainer).toBeVisible()

      // Scroll the horizontal container to bring this frame into view
      await scrollContainer.evaluate((container, idx) => {
        const frames = container.querySelectorAll('.snap-start')
        if (frames[idx]) {
          frames[idx].scrollIntoView({ behavior: 'instant', inline: 'center' })
        }
      }, frame.index)

      // Wait for scroll to complete and frame to stabilize
      await page.waitForTimeout(300)

      // Take screenshot of just the frame (390px wide, device scale 2)
      const screenshot = await frameContainer.screenshot({
        path: `docs/design/d1/${frameNames[frameIndex]}.png`,
      })

      expect(screenshot).toBeTruthy()
    })
  })
})