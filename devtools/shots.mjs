// Takes the four staged screenshots from shots.json, 1280x800 JPEG, each
// under 256 KiB. Run: node devtools/shots.mjs   (serve.ts must be running)
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const BASE = 'http://localhost:8081';
const shots = JSON.parse(readFileSync(new URL('../shots.json', import.meta.url), 'utf8'));

const browser = await chromium.launch({
  executablePath: `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`,
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('pageerror', (err) => console.log('PAGEERROR', String(err)));
page.on('console', (msg) => {
  if (msg.type() === 'error') console.log('CONSOLE ERROR', msg.text());
});

for (const shot of shots) {
  await page.goto(`${BASE}/${shot.query}`);
  await page.waitForFunction(() => window.__shotReady === true, { timeout: 10000 });
  const path = `screenshots/${shot.name}`;
  await page.screenshot({ path, type: 'jpeg', quality: 88 });
  const { size } = await import('node:fs').then((fs) => fs.statSync(path));
  console.log(`${shot.name}: ${size} bytes ${size < 262144 ? '(under 256 KiB)' : '(OVER 256 KiB!)'}`);
}
await browser.close();
