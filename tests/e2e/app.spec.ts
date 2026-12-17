import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { addToPlan, makePdf, onboard, runDemo } from './helpers';

test.describe('ReMotion AI end-to-end', () => {
  test('landing renders and the app makes no third-party requests', async ({ page }) => {
    const foreign: string[] = [];
    page.on('request', (r) => { const u = new URL(r.url()); if (!['127.0.0.1', 'localhost'].includes(u.hostname) && !['data:', 'blob:'].includes(u.protocol)) foreign.push(r.url()); });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    for (const path of ['/#/exercises', '/#/science', '/#/about', '/#/settings', '/#/dashboard']) { await page.goto(path); await expect(page.getByRole('heading', { level: 1 })).toBeVisible(); }
    expect(foreign).toEqual([]);
  });

  test('capture requires onboarding consent', async ({ page }) => {
    await page.goto('/#/session/dorsiflexion?mode=demo');
    await expect(page).toHaveURL(/#\/onboarding/);
  });

  test('demo flow: synthetic session → results → exports → dashboard', async ({ page }) => {
    await onboard(page);
    await runDemo(page, 'dorsiflexion');
    await expect(page.getByText(/Demo · datos sintéticos|Demo · synthetic data/).first()).toBeVisible();
    await expect(page.locator('[data-obs="incomplete"]')).toBeVisible();
    await expect(page.locator('[data-obs="comp_knee_motion"]')).toBeVisible();
    await expect(page.getByTestId('score')).toBeVisible();
    const [csv] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export-csv').click()]);
    const text = readFileSync((await csv.path())!, 'utf8');
    expect(csv.suggestedFilename()).toMatch(/\.csv$/);
    expect(text.split('\n')[0]).toContain('session_id,created_at,exercise_id');
    expect(text.trim().split('\n')).toHaveLength(9); // header + 8 synthetic reps
    const [json] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export-json').click()]);
    const parsed = JSON.parse(readFileSync((await json.path())!, 'utf8'));
    expect(parsed.sessions[0].synthetic).toBe(true);
    expect(parsed.sessions[0].metrics.repsTotal).toBe(8);
    // second session → dashboard trend + comparison
    await runDemo(page, 'dorsiflexion');
    await page.goto('/#/dashboard');
    await expect(page.getByTestId('vs-previous')).toBeVisible();
    await page.goto('/#/compare');
    await expect(page.getByTestId('compare-table')).toBeVisible();
    await page.goto('/#/settings');
    await expect(page.getByTestId('stored-count')).toHaveText('2');
  });

  test('annotated video export produces a real video file with a matching extension', async ({ page }) => {
    test.setTimeout(180_000);
    await onboard(page);
    await runDemo(page, 'heel_raise_bilateral');
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 150_000 }), page.getByTestId('export-video').click()]);
    const buf = readFileSync((await dl.path())!);
    expect(buf.length).toBeGreaterThan(50_000);
    const name = dl.suggestedFilename();
    if (name.endsWith('.webm')) expect(buf.subarray(0, 4).toString('hex')).toBe('1a45dfa3'); // EBML magic
    else { expect(name).toMatch(/\.mp4$/); expect(buf.subarray(4, 8).toString('latin1')).toBe('ftyp'); }
  });

  test('real captures are gated by the professional plan; manual log works', async ({ page }) => {
    await onboard(page);
    await page.goto('/#/session/ankle_circles?mode=manual');
    await expect(page.getByTestId('start-session')).toBeDisabled();
    await addToPlan(page, 'ankle_circles');
    await page.goto('/#/session/ankle_circles?mode=manual');
    await page.getByTestId('start-session').click();
    await page.getByTestId('save-session').click();
    await expect(page).toHaveURL(/#\/results\//);
    await expect(page.getByText(/Registro manual|Manual log/).first()).toBeVisible();
  });

  test('denied camera permission is handled with a clear message', async ({ page }) => {
    await page.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('denied', 'NotAllowedError')); });
    await onboard(page);
    await addToPlan(page, 'dorsiflexion');
    await page.goto('/#/session/dorsiflexion?mode=camera');
    await page.getByTestId('start-session').click();
    await expect(page.getByTestId('camera-problem')).toHaveAttribute('data-phase', 'denied');
  });

  test('delete everything really clears local data', async ({ page }) => {
    await onboard(page);
    await runDemo(page, 'plantarflexion');
    await page.goto('/#/settings');
    page.on('dialog', (d) => void d.accept());
    await page.getByTestId('wipe').click();
    await expect(page.getByTestId('stored-count')).toHaveText('0');
    expect(await page.evaluate(() => localStorage.getItem('remotion.prefs.v1'))).not.toContain('"onboarded":true');
  });

  test('intake: reads a report on-device, drafts a plan that still needs professional confirmation', async ({ page }) => {
    await onboard(page);
    await page.goto('/#/intake');
    await expect(page.getByTestId('orientation')).toHaveAttribute('data-status', 'see_professional');
    await page.getByTestId('flag-numb_cold').check();
    await expect(page.getByTestId('orientation')).toHaveAttribute('data-status', 'urgent');
    await expect(page.getByTestId('intake-add')).toBeDisabled();
    await page.getByTestId('flag-numb_cold').uncheck();
    await page.getByTestId('intake-evaluated').check();
    await page.getByTestId('intake-wb').selectOption('none');
    await expect(page.getByTestId('pick-ankle_pumps')).toBeVisible();
    await expect(page.getByTestId('pick-heel_raise_bilateral')).toHaveCount(0);
    // A real text PDF, built in the test, is read by pdf.js inside the page.
    await page.getByTestId('report-file').setInputFiles({ name: 'informe.pdf', mimeType: 'application/pdf', buffer: makePdf(['Indicaciones: 10 sesiones.', 'Dorsiflexion activa del tobillo.', 'Evitar inversion forzada.', 'Elevacion de talones bilateral.']) });
    await expect(page.getByTestId('report-file-msg')).toContainText(/1 p[aá]gina|1 page/);
    await expect(page.getByTestId('report-text')).toHaveValue(/Dorsiflexion activa/);
    await page.getByTestId('report-analyse').click();
    await expect(page.getByTestId('report-findings')).toContainText(/10 sesiones|10 sessions/);
    await expect(page.getByTestId('pick-dorsiflexion').first()).toBeChecked();
    await expect(page.getByTestId('pick-heel_raise_bilateral')).toBeChecked();
    await expect(page.getByTestId('pick-inversion')).not.toBeChecked(); // mentioned with a restriction
    await page.getByTestId('intake-save').click();
    await page.getByTestId('intake-add').click();
    await expect(page).toHaveURL(/#\/plan\?draft=1/);
    await expect(page.getByTestId('plan-confirm')).not.toBeChecked();
    await expect(page.getByRole('heading', { name: /Dorsiflexi[oó]n activa|Active dorsiflexion/ })).toBeVisible();
    // Still gated: a draft does not unlock real capture.
    await page.goto('/#/session/dorsiflexion?mode=camera');
    await expect(page.getByTestId('start-session')).toBeDisabled();
    // The report text itself is not persisted.
    await page.goto('/#/intake');
    await expect(page.getByTestId('intake-evaluated')).toBeChecked();
    await expect(page.getByTestId('report-text')).toHaveValue('');
  });

  test('exercise animation and countdown setting are present', async ({ page }) => {
    await onboard(page);
    await page.goto('/#/exercises/heel_raise_bilateral');
    await expect(page.getByTestId('exercise-animation')).toBeVisible();
    await addToPlan(page, 'heel_raise_bilateral');
    await page.goto('/#/session/heel_raise_bilateral?mode=camera');
    await expect(page.getByTestId('countdown-note')).toContainText('5 s');
    await page.goto('/#/settings');
    await page.getByTestId('countdown-select').selectOption('10');
    await page.goto('/#/session/heel_raise_bilateral?mode=camera');
    await expect(page.getByTestId('countdown-note')).toContainText('10 s');
  });

  test('accessibility: no serious or critical axe violations (light and dark)', async ({ page }) => {
    await onboard(page);
    await runDemo(page, 'dorsiflexion');
    const resultsUrl = page.url();
    const pages = ['/', '/#/exercises', '/#/exercises/dorsiflexion', '/#/session/dorsiflexion?mode=demo', resultsUrl, '/#/dashboard', '/#/plan', '/#/intake', '/#/settings', '/#/science', '/#/about'];
    for (const dark of [false, true]) {
      await page.emulateMedia({ colorScheme: dark ? 'dark' : 'light', reducedMotion: 'reduce' });
      for (const p of pages) {
        await page.goto(p);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await page.waitForFunction((d) => document.documentElement.classList.contains('dark') === d, dark);
        await page.waitForTimeout(250); // let theme colour transitions settle before sampling contrast
        const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
        const bad = res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
        expect(bad.map((v) => `${dark ? "dark" : "light"} ${p} ${v.id}: ${v.nodes.map((n) => n.target.join(" ") + " :: " + n.any.map((a) => a.message).join(";")).slice(0, 3).join(" | ")}`)).toEqual([]);
      }
    }
  });
});
