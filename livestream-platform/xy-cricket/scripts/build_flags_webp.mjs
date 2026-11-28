import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function run() {
  const htmlPath = path.join(__dirname, 'generate_flags.html');
  const tempPngDir = path.join(__dirname, 'temp_flags_png');
  if (!fs.existsSync(tempPngDir)) fs.mkdirSync(tempPngDir, { recursive: true });

  const rootFlagsDir = path.resolve(__dirname, '../../../../flags');
  const liveFlagsDir = path.resolve(__dirname, '../../../flags');
  const publicFlagsDir = path.resolve(__dirname, '../public/flags');

  [rootFlagsDir, liveFlagsDir, publicFlagsDir].forEach(dir => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  });

  console.log('Launching browser to capture flag vectors...');
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
    .catch(() => chromium.launch({ channel: 'msedge', headless: true }));
  const page = await browser.newPage({ viewport: { width: 1200, height: 1200, deviceScaleFactor: 2 } });

  await page.goto(`file://${htmlPath.replace(/\\/g, '/')}`, { waitUntil: 'load' });
  await page.waitForTimeout(1000);

  const flagElements = await page.locator('.flag-box').all();
  console.log(`Found ${flagElements.length} flag boxes.`);

  const flagIds = [];
  for (const el of flagElements) {
    const id = await el.getAttribute('id');
    if (!id) continue;
    flagIds.push(id);
    const pngPath = path.join(tempPngDir, `${id}.png`);
    await el.screenshot({ path: pngPath, omitBackground: false });
  }

  await browser.close();
  console.log('Finished capturing PNGs. Now converting to .webp using Python Pillow...');

  // Use python to convert to clean minimal .webp
  const pyScript = `
import os
from PIL import Image

png_dir = r"${tempPngDir.replace(/\\/g, '/')}"
target_dirs = [
    r"${rootFlagsDir.replace(/\\/g, '/')}",
    r"${liveFlagsDir.replace(/\\/g, '/')}",
    r"${publicFlagsDir.replace(/\\/g, '/')}"
]

for filename in os.listdir(png_dir):
    if filename.endswith(".png"):
        name = os.path.splitext(filename)[0]
        png_path = os.path.join(png_dir, filename)
        img = Image.open(png_path)
        # Resize smoothly to clean small dimensions 120x80
        img_small = img.resize((120, 80), Image.Resampling.LANCZOS)
        
        for tdir in target_dirs:
            out_path = os.path.join(tdir, f"{name}.webp")
            img_small.save(out_path, "WEBP", quality=92, method=6)
            # Also create alias shortcuts (e.g. sl.webp -> sri-lanka.webp, pak.webp, ind.webp)
            aliases = {
                'sri-lanka': ['sl', 'srilanka'],
                'pakistan': ['pak'],
                'india': ['ind'],
                'australia': ['aus'],
                'england': ['eng'],
                'new-zealand': ['nz'],
                'south-africa': ['sa', 'rsa'],
                'bangladesh': ['ban'],
                'afghanistan': ['afg'],
                'west-indies': ['wi'],
                'uganda': ['ugn', 'ugn-w', 'uga'],
                'rwanda': ['rwa', 'rwa-w'],
                'zimbabwe': ['zim'],
                'ireland': ['ire'],
                'scotland': ['sco'],
                'netherlands': ['ned'],
                'nepal': ['nep'],
                'usa': ['us'],
                'canada': ['can'],
                'namibia': ['nam'],
                'uae': ['uae'],
                'oman': ['omn'],
                'kenya': ['ken'],
                'papua-new-guinea': ['png']
            }
            if name in aliases:
                for alias in aliases[name]:
                    alias_path = os.path.join(tdir, f"{alias}.webp")
                    img_small.save(alias_path, "WEBP", quality=92, method=6)

print("All flags successfully converted to minimal .webp format!")
`;

  fs.writeFileSync(path.join(__dirname, 'convert_webp.py'), pyScript, 'utf8');
  execSync('python "' + path.join(__dirname, 'convert_webp.py') + '"', { stdio: 'inherit' });

  console.log('Done! All country flags generated in root flags/ and public/flags/!');
}

run().catch(console.error);
