import { expect, test } from '@playwright/test';
import { child, saved, serveAudio } from './helpers';
test('a family from the first version keeps its surahs', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ramadan_mem_v4', '["112","114"]')); await page.goto('./'); await page.getByRole('link', { name: 'Start learning' }).click();
  await page.getByLabel('What’s your name?').fill('Yusuf'); await page.getByRole('button', { name: 'Next' }).click(); await expect(page.getByText('Your 2 surahs came with you')).toBeVisible();
  await page.getByRole('button', { name: 'Next, 2 known' }).click(); await page.getByRole('button', { name: 'Bismillah' }).click(); await expect(page.getByRole('heading', { name: 'Yusuf' })).toBeVisible(); expect(Object.keys((await saved(page)).profiles[0].memorised)).toEqual(['112', '114']);
});
test('learns two new ayahs from start to finish and lights part of the tile', async ({ page }) => {
  await child(page); await serveAudio(page, { seconds: 0.2 }); await page.goto('#/today'); await page.getByRole('link', { name: /An-Nas/ }).click();
  for (let a = 1; a <= 2; a++) { await expect(page.getByText(`Ayah ${a}`, { exact: true })).toBeVisible(); for (const s of ['Repeat', 'Hide', 'Recite']) { await page.getByRole('button', { name: s, exact: true }).click(); await page.waitForTimeout(450); } await page.getByRole('button', { name: 'Show and check' }).click(); await page.getByRole('button', { name: 'Got it' }).click(); await page.waitForTimeout(450); }
  await expect(page.getByText('Ayahs 1–2')).toBeVisible(); await page.getByRole('button', { name: 'Show and check' }).click(); await page.getByRole('button', { name: 'Got it' }).click();
  await expect(page.getByText('An-Nas, 2 of 6')).toBeVisible(); expect((await saved(page)).profiles[0].ayahs['114:2'].box).toBe(1);
});
test('homework travels from teacher to child by link', async ({ page }) => {
  await child(page); await page.goto('#/class'); await page.getByLabel('Class name').fill('Sunday beginners'); await page.getByLabel('Teacher').fill('Ustadh Omar'); await page.getByRole('button', { name: 'Create class' }).click();
  await page.getByRole('button', { name: 'Add students' }).click(); await page.getByLabel('One name on each line').fill('Ali\nSara'); await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByRole('button', { name: 'Ali is here' }).click(); await page.getByRole('button', { name: 'Hear Sara' }).click(); await page.getByRole('button', { name: 'One more mistake' }).click(); await page.getByRole('button', { name: 'Almost' }).click(); await expect(page.getByText('An-Nas 1–3, almost')).toBeVisible();
  await page.getByRole('button', { name: 'Homework' }).click(); await page.getByRole('button', { name: 'Make the code' }).click(); await expect(page.getByRole('img', { name: /QR code: Homework/ })).toBeVisible();
  const hw = (await saved(page)).classes[0].homework[0], code = Buffer.from(JSON.stringify([1, hw.id, hw.className, hw.teacher, hw.surah, hw.from, hw.to, hw.due, hw.note])).toString('base64url');
  await page.goto(`#/homework/${code}`); await expect(page.getByRole('heading', { name: 'An-Nas' })).toBeVisible(); await page.getByRole('button', { name: 'Maryam' }).click(); await expect(page.getByRole('link', { name: /An-Nas 1–6/ })).toBeVisible();
});
test('every screen fits the window without errors', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message)); await child(page); await serveAudio(page);
  for (const r of ['/', '/today', '/surahs', '/surah/1', '/surah/2', '/learn/114', '/revise', '/practice', '/practice/next/112', '/practice/gap/112', '/practice/order/112', '/wall', '/settings', '/certificate/1', '/class', '/about', '/start', '/homework/zzz', '/progress/zzz', '/surah/999', '/nowhere']) { await page.goto(`#${r}`); await page.waitForTimeout(250); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), r).toBeLessThanOrEqual(0); await expect.poll(async () => (await page.locator('#root').innerText()).length, { message: r }).toBeGreaterThan(20); }
  expect(errors).toEqual([]);
});
test('finishes each game', async ({ page }) => {
  await child(page); await serveAudio(page);
  for (const g of ['next', 'gap']) { await page.goto(`#/practice/${g}/109`); for (let i = 0; i < 5; i++) { const o = page.locator('.quran').locator('xpath=ancestor::button'); await o.first().click(); await page.getByRole('button', { name: 'Next' }).click(); await page.waitForTimeout(350); if (await page.getByRole('button', { name: 'Play again' }).isVisible()) break; } await expect(page.getByRole('button', { name: 'Play again' })).toBeVisible(); }
});
