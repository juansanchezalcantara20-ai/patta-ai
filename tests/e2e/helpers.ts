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

/** Builds a minimal single-page PDF with a real text layer (one line per entry, ASCII only). */
export function makePdf(lines: string[]): Buffer {
  const esc = (t: string) => t.replace(/([\\()])/g, '\\$1');
  const stream = `BT /F1 12 Tf 50 780 Td 16 TL ${lines.map((l) => `(${esc(l)}) Tj T*`).join(' ')} ET`;
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let out = '%PDF-1.4\n';
  const offsets: number[] = [];
  objs.forEach((o, i) => { offsets.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}
