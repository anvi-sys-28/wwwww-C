import { chromium } from 'playwright';

async function verify() {
  console.log('Starting verification of CREX cartoon batsmen & bowler widget and WebP flags...');
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
    .catch(() => chromium.launch({ channel: 'msedge', headless: true }));
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  // 1. Check Homepage WebP Flags
  console.log('Navigating to http://localhost:5174/ ...');
  try {
    await page.goto('http://localhost:5174/', { waitUntil: 'domcontentloaded', timeout: 15000 });
  } catch (e) {
    console.log('Timeout waiting for domcontentloaded, continuing...');
  }
  await page.waitForTimeout(2500);

  const flagImgs = await page.locator('img[src*="/flags/"]').all();
  console.log(`Found ${flagImgs.length} WebP flag images on homepage.`);
  for (const img of flagImgs.slice(0, 4)) {
    const src = await img.getAttribute('src');
    console.log('  Flag src:', src);
  }

  const flagsScreenshot = 'C:/Users/jashw/.gemini/antigravity/brain/92c3d813-41b8-4786-b8b3-b51fe3ae712e/flags_webp_homepage_verification.png';
  await page.screenshot({ path: flagsScreenshot });
  console.log('Saved flags verification screenshot:', flagsScreenshot);

  // 2. Check Match Details Page for CREX Cartoon Batsmen & Bowlers Widget
  // First check if a live match link exists, or navigate directly to match details
  const matchLinks = await page.locator('a[href*="/match/"]').all();
  let matchUrl = 'http://localhost:5174/match/m-nz-ind';
  if (matchLinks.length > 0) {
    const href = await matchLinks[0].getAttribute('href');
    if (href) matchUrl = `http://localhost:5174${href}`;
  }
  console.log('Navigating to Match Details Page:', matchUrl);
  try {
    await page.goto(matchUrl, { waitUntil: 'domcontentloaded', timeout: 15000 });
  } catch (e) {
    console.log('Timeout on match details page, continuing...');
  }
  await page.waitForTimeout(3000);

  const crexCard = page.locator('text=P\'ship :').first();
  console.log('CREX Player Card P\'ship visible:', await crexCard.isVisible().catch(() => false));

  const crexScreenshot = 'C:/Users/jashw/.gemini/antigravity/brain/92c3d813-41b8-4786-b8b3-b51fe3ae712e/crex_cartoon_batsmen_bowlers_widget.png';
  await page.screenshot({ path: crexScreenshot, fullPage: false });
  console.log('Saved CREX cartoon batsmen & bowlers screenshot:', crexScreenshot);

  await browser.close();
  console.log('Verification script completed!');
}

verify().catch(console.error);
