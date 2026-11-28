import { chromium } from 'playwright';

async function verify() {
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true });
  } catch (err) {
    console.log('Chrome channel failed, trying msedge...');
    browser = await chromium.launch({ channel: 'msedge', headless: true });
  }
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('--- Step 1: Checking Home Page (http://localhost:5174/) ---');
  try {
    await page.goto('http://localhost:5174/', { waitUntil: 'networkidle', timeout: 15000 });
  } catch (e) {
    console.log('Networkidle timeout, proceeding...');
  }
  await page.waitForTimeout(2500);

  // Take Home Page Screenshot
  const homeScreenshot = 'C:/Users/jashw/.gemini/antigravity/brain/92c3d813-41b8-4786-b8b3-b51fe3ae712e/homepage_fixed_flags.png';
  await page.screenshot({ path: homeScreenshot, fullPage: false });
  console.log('Homepage screenshot saved:', homeScreenshot);

  // Check SVG flags on homepage
  const svgCount = await page.locator('svg').count();
  console.log('Total SVGs found on homepage:', svgCount);

  console.log('--- Step 2: Checking Play Page (http://localhost:5174/play) ---');
  try {
    await page.goto('http://localhost:5174/play', { waitUntil: 'networkidle', timeout: 15000 });
  } catch (e) {
    console.log('Networkidle timeout on /play, proceeding...');
  }
  
  // If preloader is visible, wait for it or click skip
  try {
    const skipBtn = page.getByText(/SKIP/i);
    if (await skipBtn.isVisible({ timeout: 1000 })) {
      await skipBtn.click();
    }
  } catch (_) {}
  
  await page.waitForTimeout(3500);

  // Verify "Live Events" and "Admin" buttons are not present in header
  const liveEventsBtn = await page.locator('header').getByText('Live Events').count();
  const adminBtn = await page.locator('header').getByText('Admin').count();
  console.log('Header "Live Events" button count (should be 0):', liveEventsBtn);
  console.log('Header "Admin" button count (should be 0):', adminBtn);

  // Take Sidebar close-up Screenshot and full page Screenshot
  const sidebarScreenshot = 'C:/Users/jashw/.gemini/antigravity/brain/92c3d813-41b8-4786-b8b3-b51fe3ae712e/sidebar_15pct_black_filter.png';
  const sidebar = page.locator('aside').first();
  if (await sidebar.isVisible()) {
    await sidebar.screenshot({ path: sidebarScreenshot });
    console.log('Sidebar screenshot saved:', sidebarScreenshot);
  }

  const playScreenshot = 'C:/Users/jashw/.gemini/antigravity/brain/92c3d813-41b8-4786-b8b3-b51fe3ae712e/play_page_header_fixed_flags.png';
  await page.screenshot({ path: playScreenshot, fullPage: false });
  console.log('Play page screenshot saved:', playScreenshot);

  await browser.close();
  console.log('Verification complete!');
}

verify().catch(console.error);
