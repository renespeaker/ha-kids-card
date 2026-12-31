// Vorschaubilder mit ausgedachten Daten: npm run build && NODE_PATH=$(npm root -g) node test/preview.mjs [Zielordner]
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { CONFIG, makeHass } from './fixture.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2] || 'docs';
const card = readFileSync('dist/ha-kids-card.js', 'utf8');
const EVENING = '2027-01-14 3f.3f 7.3 f.f 12.10';
const browser = await chromium.launch();
for (const [file, scene, dark, time, store, tap] of [
  ['vorschau', 'schule', false, '07:12', '2027-01-14 f.7 0.0 7.7 12.10'],
  ['vorschau-konfetti', 'schule', false, '07:18', '2027-01-14 1f.f 0.0 7.7 12.10', '[data-kid="0"][data-task="5"]'],
  ['vorschau-abend', 'schule', true, '18:05', EVENING],
  ['vorschau-frei', 'frei', false, '08:30', '2027-01-14 3.1 0.0 7.7 12.10'],
]) {
  const now = new Date(`2027-01-14T${time}:00+01:00`);
  const page = await browser.newPage({ viewport: { width: 1280, height: 1024 }, deviceScaleFactor: 2, timezoneId: 'Europe/Berlin', locale: 'de-DE' });
  page.on('pageerror', (e) => console.log('Seitenfehler:', e.message));
  await page.clock.setFixedTime(now);
  await page.route('**/*', (r) => (r.request().url() === 'http://preview.local/' ? r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><body style="margin:0"></body>' }) : r.abort()));
  await page.goto('http://preview.local/');
  await page.addScriptTag({ content: card });
  await page.evaluate(`(() => { const el = document.createElement('ha-kids-card'); el.setConfig(${JSON.stringify(CONFIG)}); document.body.append(el); el.hass = (${makeHass.toString()})(new Date(${+now}), '${scene}', ${dark}, '${store}'); })()`);
  await page.waitForTimeout(500);
  const over = await page.evaluate(() => [...document.querySelector('ha-kids-card').shadowRoot.querySelectorAll('.card,.cut,.tk,.rw>div,.wx-b')].filter((e) => e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 1).map((e) => `${e.id || e.textContent} ${e.scrollWidth}/${e.clientWidth} ${e.scrollHeight}/${e.clientHeight}`));
  console.log(file, over);
  if (tap) {
    await page.locator('ha-kids-card').locator(tap).click();
    // Konfetti an einer festen Stelle anhalten, damit es auf dem Bild zu sehen ist
    await page.evaluate(() => document.querySelector('ha-kids-card').shadowRoot.getElementById('fx').getAnimations({ subtree: true }).forEach((a) => { a.pause(); a.currentTime = a.effect.getTiming().duration < 1900 ? 420 : 1700; }));
  }
  await page.screenshot({ path: `${out}/${file}.png` });
  await page.close();
}
await browser.close();
