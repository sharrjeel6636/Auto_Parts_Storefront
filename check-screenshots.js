const { chromium } = require('playwright');
const fs = require('fs');

async function checkFrames() {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  
  await page.goto('http://localhost:3000/dev/design/d1');
  await page.waitForLoadState('networkidle');
  await page.waitForSelector('text=D1 Fit States Preview');
  
  // Check each frame for overflow
  const frames = await page.locator('div.flex.flex-col.items-center.shrink-0.snap-start.w-\[390px\]').all();
  
  for (let i = 0; i < frames.length; i++) {
    const frame = frames[i];
    const caption = await frame.locator('p.font-mono').textContent();
    console.log(`\n=== Frame ${i}: ${caption} ===`);
    
    // Check for elements with overflow
    const overflowElements = await frame.locator('*').evaluateAll(elements => {
      return elements
        .filter(el => {
          const style = window.getComputedStyle(el);
          return el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight;
        })
        .map(el => ({
          tag: el.tagName,
          class: el.className,
          text: el.textContent?.substring(0, 100),
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
          scrollHeight: el.scrollHeight,
          clientHeight: el.clientHeight,
        }));
    });
    
    if (overflowElements.length > 0) {
      console.log('OVERFLOW DETECTED:');
      overflowElements.forEach(el => {
        console.log(`  ${el.tag}.${el.class}: ${el.scrollWidth}x${el.scrollHeight} > ${el.clientWidth}x${el.clientHeight}`);
        console.log(`    Text: "${el.text}"`);
      });
    } else {
      console.log('No overflow detected');
    }
  }
  
  await browser.close();
}

checkFrames().catch(console.error);
