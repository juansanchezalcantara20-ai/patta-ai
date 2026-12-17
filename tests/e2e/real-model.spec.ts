import { expect, test } from '@playwright/test';
import { addToPlan, onboard } from './helpers';

/**
 * Runs the REAL pose model (MediaPipe, WASM) in the browser.
 *   REAL_VIDEO=/path/video.mp4      a video file showing a full-body person
 *   FAKE_CAMERA_FILE=/path/file.y4m the same content served as a fake webcam
 * Media is not stored in the repository (licensing/privacy); see docs/TEST_REPORT.md.
 */
const video = process.env.REAL_VIDEO;
const cam = process.env.FAKE_CAMERA_FILE;

test.describe('real pose model', () => {
  test('recorded-video route: detects a person, calibrates and measures a hold', async ({ page }) => {
    test.skip(!video, 'REAL_VIDEO not provided');
    test.setTimeout(300_000);
    await onboard(page);
    await addToPlan(page, 'balance_double');
    await page.goto('/#/session/balance_double?mode=video');
    await page.getByTestId('start-session').click();
    await page.getByTestId('video-input').setInputFiles(video!);
    await expect(page.getByTestId('save-session')).toBeVisible({ timeout: 280_000 });
    await page.getByTestId('save-session').click();
    await expect(page).toHaveURL(/#\/results\//);
    const json = await page.evaluate(async () => {
      const open = indexedDB.open('remotion-ai');
      const db: IDBDatabase = await new Promise((r) => { open.onsuccess = () => r(open.result); });
      const all: { quality: { coverage: number; meanConfidence: number; framesTotal: number; fps: number }; model: { model: string; delegate: string }; metrics: { durationMs: number; hold: { durationMs: number; swayRms: number } }; calibration: unknown }[] = await new Promise((r) => { const q = db.transaction('sessions').objectStore('sessions').getAll(); q.onsuccess = () => r(q.result); });
      return all[all.length - 1];
    });
    console.log('REAL_VIDEO_RESULT', JSON.stringify({ quality: json.quality, model: json.model, durationMs: json.metrics.durationMs, hold: json.metrics.hold }));
    expect(json.model.model).toContain('pose_landmarker');
    expect(json.calibration).not.toBeNull();
    expect(json.quality.coverage).toBeGreaterThan(0.9);
    expect(json.metrics.hold.durationMs).toBeGreaterThan(3000);
    // Timestamps come from the media: analysed duration ≈ file duration (6 s).
    expect(Math.abs(json.metrics.durationMs - 6000)).toBeLessThan(250);
    await page.screenshot({ path: 'test-results/real-video-results.png', fullPage: true });
  });

  test('live-camera route: real getUserMedia stream, landmarks and HUD', async ({ page }) => {
    test.skip(!cam, 'FAKE_CAMERA_FILE not provided');
    test.setTimeout(180_000);
    await onboard(page);
    await addToPlan(page, 'balance_double');
    await page.goto('/#/session/balance_double?mode=camera');
    await page.getByTestId('start-session').click();
    // Nothing is measured during the countdown; it then disappears and tracking starts.
    await expect(page.getByTestId('countdown')).toBeVisible({ timeout: 120_000 });
    await expect(page.getByTestId('finish-capture')).toBeDisabled();
    await page.screenshot({ path: 'test-results/real-camera-countdown.png' });
    await expect(page.getByTestId('countdown')).toBeHidden({ timeout: 60_000 });
    await expect(page.getByTestId('hud-status')).toHaveAttribute('data-status', 'tracking', { timeout: 120_000 });
    await page.waitForTimeout(4000);
    await page.screenshot({ path: 'test-results/real-camera-live.png' });
    await page.getByTestId('finish-capture').click();
    await page.getByTestId('save-session').click();
    await expect(page).toHaveURL(/#\/results\//);
    await expect(page.getByText(/Cámara|Camera/).first()).toBeVisible();
  });
});
