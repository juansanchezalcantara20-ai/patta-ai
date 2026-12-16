import { expect, type Page } from '@playwright/test';

/** Marks onboarding as done and (optionally) seeds a confirmed plan through the real UI storage. */
export async function onboard(page: Page) {
  await page.goto('/#/onboarding');
  for (let i = 0; i < 3; i++) await page.getByTestId('onboarding-next').click();
  for (const k of ['a', 'b', 'c']) await page.getByTestId(`consent-${k}`).check();
  await page.getByTestId('onboarding-finish').click();
  await expect(page).toHaveURL(/#\/exercises/);
}

export async function addToPlan(page: Page, exerciseId: string) {
  await page.goto('/#/plan');
  await page.getByTestId('plan-pick').selectOption(exerciseId);
  await page.getByTestId('plan-add').click();
  await page.getByTestId('plan-confirm').check();
  await page.getByTestId('plan-save').click();
  await expect(page.getByText(/Plan guardado|Plan saved/)).toBeVisible();
}

export async function runDemo(page: Page, exerciseId: string) {
  await page.goto(`/#/session/${exerciseId}?mode=demo`);
  await page.getByTestId('start-session').click();
  await page.getByTestId('demo-skip').click();
  await page.getByTestId('save-session').click();
  await expect(page).toHaveURL(/#\/results\//);
}
