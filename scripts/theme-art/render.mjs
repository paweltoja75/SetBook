// Generuje tła motywów do src/assets/themes/*.webp. Użycie: node scripts/theme-art/render.mjs [id…] (wymaga Playwright z Chromium).
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = new URL('.', import.meta.url), out = new URL('../../src/assets/themes/', here);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch(), page = await browser.newPage();
const font = readFileSync(new URL('../../src/fonts/themes/rubik-wet-paint.woff2', here)).toString('base64');
await page.setContent(`<style>@font-face{font-family:Wet;src:url(data:font/woff2;base64,${font})}</style>`);
await page.evaluate(() => document.fonts.load('40px Wet'));
await page.addScriptTag({ path: new URL('art.js', here).pathname });
const ids = process.argv.slice(2).length ? process.argv.slice(2) : await page.evaluate(() => window.ART_IDS);
for (const id of ids) {
  const buf = Buffer.from((await page.evaluate(i => window.renderArt(i), id)).split(',')[1], 'base64');
  writeFileSync(new URL(id + '.webp', out), buf);
  console.log(id, Math.round(buf.length / 1024) + ' KB');
}
await browser.close();
