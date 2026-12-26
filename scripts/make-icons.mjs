// Draws the app icons from public/icon.svg. Run after changing the logo: node scripts/make-icons.mjs
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
const svg = readFileSync('public/icon.svg', 'utf8'), browser = await chromium.launch();
for (const [name, size, pad, square] of [['icon-180', 180, 0, true], ['icon-192', 192, 0, false], ['icon-512', 512, 0, false], ['icon-maskable', 512, 52, true]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>*{margin:0}body{background:${square ? '#173f9e' : 'transparent'};padding:${pad}px;box-sizing:border-box}svg{display:block;width:${size - 2 * pad}px;height:${size - 2 * pad}px}</style>${svg}`);
  await page.screenshot({ path: `public/${name}.png`, omitBackground: true }); await page.close();
}
await browser.close();
