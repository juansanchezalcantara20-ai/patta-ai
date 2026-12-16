// Regenerates docs/screenshots from the running preview build (npm run build && npm run preview).
// Every capture uses the synthetic demo: no real person or personal data appears.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const base = process.env.BASE_URL ?? 'http://127.0.0.1:4173';
const out = 'docs/screenshots';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
async function session(opts, fn) {
  const ctx = await browser.newContext({ deviceScaleFactor: 2, locale: 'en-US', ...opts });
  const page = await ctx.newPage();
  await page.addInitScript(() => localStorage.setItem('remotion.prefs.v1', JSON.stringify({ lang: 'en', theme: 'system', onboarded: true, consentAt: new Date().toISOString() })));
  await fn(page);
  await ctx.close();
}
const demo = async (page, id) => {
  await page.goto(`${base}/#/session/${id}?mode=demo`);
  await page.getByTestId('start-session').click();
  await page.getByTestId('demo-skip').click();
  await page.getByTestId('save-session').click();
  await page.waitForURL(/results/);
};
await session({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' }, async (page) => {
  await page.goto(base); await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/01-landing.png` });
  await page.goto(`${base}/#/exercises/dorsiflexion`); await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/02-exercise-anatomy.png`, fullPage: true });
  await page.goto(`${base}/#/session/dorsiflexion?mode=demo`);
  await page.getByTestId('start-session').click();
  await page.waitForTimeout(9000);
  await page.screenshot({ path: `${out}/03-live-demo.png` });
  await page.getByTestId('demo-skip').click(); await page.getByTestId('save-session').click(); await page.waitForURL(/results/);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/04-results.png`, fullPage: true });
  for (const id of ['dorsiflexion', 'dorsiflexion', 'heel_raise_bilateral']) await demo(page, id);
  await page.goto(`${base}/#/dashboard`); await page.waitForTimeout(800);
  await page.getByTestId('filter-exercise').selectOption('dorsiflexion'); await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/05-dashboard.png`, fullPage: true });
  await page.goto(`${base}/#/compare`); await page.waitForTimeout(800);
  await page.screenshot({ path: `${out}/06-compare.png`, fullPage: true });
  await page.goto(`${base}/#/science`); await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/07-science.png` });
});
await session({ viewport: { width: 390, height: 844 }, colorScheme: 'dark', isMobile: true, hasTouch: true }, async (page) => {
  await page.goto(base); await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/08-mobile-landing-dark.png` });
  await page.goto(`${base}/#/session/heel_raise_bilateral?mode=demo`);
  await page.getByTestId('start-session').click(); await page.waitForTimeout(7000);
  await page.screenshot({ path: `${out}/09-mobile-live-dark.png` });
  await page.getByTestId('demo-skip').click(); await page.getByTestId('save-session').click(); await page.waitForURL(/results/); await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/10-mobile-results-dark.png` });
});
await browser.close();
console.log('screenshots written to', out);
