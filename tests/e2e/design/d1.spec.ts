import { test, expect } from '@playwright/test';

test.setTimeout(120000);

test('generate design screenshots', async ({ page }) => {
  // Give dev server time to start if needed
  await page.goto('http://localhost:3000/dev/design/d1', { timeout: 60000 });
  
  await page.waitForLoadState('networkidle');

  const frames = page.locator('.flex-shrink-0');
  const count = await frames.count();
  
  for (let i = 0; i < count; i++) {
    const frame = frames.nth(i);
    await frame.screenshot({ 
        path: 'docs/design/d1/frame-' + i + '.png'
    });
  }
});
