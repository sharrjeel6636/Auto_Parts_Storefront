import { test, expect } from '@playwright/test';
import path from 'path';

test('generate D2 design screenshots', async ({ page }) => {
  await page.goto('http://localhost:3000/dev/design/d2', { timeout: 60000 });
  await page.waitForLoadState('networkidle');

  const frames = page.locator('.flex-shrink-0');
  const count = await frames.count();
  
  for (let i = 0; i < count; i++) {
    const frame = frames.nth(i);
    const title = await frame.locator('h3').innerText();
    const fileName = title.toLowerCase().replace(/\\s+/g, '-').replace(/\\//g, '-').replace(/-+/g, '-').replace(/^-/,'').replace(/-$/,'') + '.png';
    await frame.screenshot({ 
        path: path.join(process.cwd(), 'docs/design/d2-search-filters-categories', fileName)
    });
  }
});
