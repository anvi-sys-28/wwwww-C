import { chromium } from 'playwright';

async function testSidebar() {
  console.log('Launching browser...');
  const browser = await chromium.launch({ channel: 'chrome', headless: true }).catch(() => chromium.launch({ channel: 'msedge', headless: true }));
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('Navigating to http://localhost:5174/play ...');
  await page.goto('http://localhost:5174/play', { waitUntil: 'domcontentloaded' });

  // Skip preloader if shown
  try {
    const skipBtn = page.getByText(/SKIP/i);
    if (await skipBtn.isVisible({ timeout: 1500 })) {
      await skipBtn.click();
    }
  } catch (_) {}

  await page.waitForTimeout(3000);

  const sidebar = page.locator('aside').first();
  const initialBox = await sidebar.boundingBox();
  console.log('Initial Sidebar Bounding Box (Should be open ~256px wide):', initialBox);

  // Take screenshot of 35% black filter sidebar
  const sidebar35Screenshot = 'C:/Users/jashw/.gemini/antigravity/brain/92c3d813-41b8-4786-b8b3-b51fe3ae712e/sidebar_35pct_black_filter.png';
  await sidebar.screenshot({ path: sidebar35Screenshot });
  console.log('Saved 35% black filter sidebar screenshot:', sidebar35Screenshot);

  // Find the hamburger 3-line menu button in the header
  const menuButton = page.locator('header button[title="Toggle Sports Menu"]');
  console.log('Menu button found:', await menuButton.count());

  // Click 1: Close sidebar
  console.log('Clicking 3-lines menu button to CLOSE sidebar...');
  await menuButton.click();
  await page.waitForTimeout(600);

  const closedBox = await sidebar.boundingBox();
  console.log('Sidebar Bounding Box after Click 1 (Should be 0 width or hidden):', closedBox);

  const closedScreenshot = 'C:/Users/jashw/.gemini/antigravity/brain/92c3d813-41b8-4786-b8b3-b51fe3ae712e/play_page_sidebar_closed.png';
  await page.screenshot({ path: closedScreenshot, fullPage: false });
  console.log('Saved closed sidebar screenshot:', closedScreenshot);

  // Click 2: Reopen sidebar
  console.log('Clicking 3-lines menu button to REOPEN sidebar...');
  await menuButton.click();
  await page.waitForTimeout(600);

  const reopenedBox = await sidebar.boundingBox();
  console.log('Sidebar Bounding Box after Click 2 (Should be open ~256px wide):', reopenedBox);

  const reopenedScreenshot = 'C:/Users/jashw/.gemini/antigravity/brain/92c3d813-41b8-4786-b8b3-b51fe3ae712e/play_page_sidebar_reopened.png';
  await page.screenshot({ path: reopenedScreenshot, fullPage: false });
  console.log('Saved reopened sidebar screenshot:', reopenedScreenshot);

  await browser.close();
  console.log('Sidebar toggle test completed successfully!');
}

testSidebar().catch(console.error);
