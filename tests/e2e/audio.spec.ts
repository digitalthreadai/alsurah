import { expect, test } from '@playwright/test';
import { child, serveAudio } from './helpers';
const file = (s: string) => s.split('/').pop();
test('plays a surah from the basmalah to the last ayah, then stops', async ({ page }) => {
  await child(page); const a = await serveAudio(page, { seconds: 0.4 }); await page.goto('#/surah/108');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('[data-ayah="3"].\\!border-accent')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible({ timeout: 10_000 });
  expect([...new Set(a.asked.map(file))]).toEqual(['001001.mp3', '108001.mp3', '108002.mp3', '108003.mp3']);
});
test('switches to a second server when the first is down', async ({ page }) => {
  await child(page); const a = await serveAudio(page, { down: ['verses.quran.com'], seconds: 3 }); await page.goto('#/surah/112');
  await page.getByRole('button', { name: 'Play from ayah 2' }).click(); await expect(page.getByRole('button', { name: 'Pause ayah 2' })).toBeVisible();
  await expect.poll(() => a.asked.some((x) => x.startsWith('everyayah.com') && x.endsWith('112002.mp3'))).toBe(true); await expect(page.getByRole('alert')).toHaveCount(0);
});
test('says so when nothing loads, and recovers on retry', async ({ page }) => {
  await child(page); const a = await serveAudio(page, { down: ['verses.quran.com', 'everyayah.com'], seconds: 3 }); await page.goto('#/surah/112');
  await page.getByRole('button', { name: 'Play from ayah 1' }).click(); await expect(page.getByRole('alert')).toContainText('did not load');
  a.down = []; await page.getByRole('button', { name: 'Play', exact: true }).click(); await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible(); await expect(page.getByRole('alert')).toHaveCount(0);
});
test('pause, next, reciter change and leaving the page all behave', async ({ page }) => {
  await child(page); const a = await serveAudio(page, { seconds: 6 }); await page.goto('#/surah/112');
  await page.getByRole('button', { name: 'Play from ayah 2' }).click(); await page.getByRole('button', { name: 'Pause', exact: true }).click(); await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Next ayah' }).click(); await expect(page.getByRole('button', { name: 'Pause ayah 3' })).toBeVisible();
  await page.getByRole('button', { name: 'Reciter, speed and repeat' }).click(); await page.getByRole('radio', { name: /Husary Slow/ }).click(); await expect.poll(() => a.asked.at(-1)).toContain('Husary_Muallim_128kbps/112003.mp3');
  await page.getByRole('radio', { name: '0.75×' }).click(); await page.getByRole('button', { name: 'Close' }).click(); await page.getByRole('button', { name: 'All surahs' }).click();
  const before = a.asked.length; await page.waitForTimeout(600); expect(a.asked.length).toBe(before);
});
test('repeat step leaves a gap for the child, three times', async ({ page }) => {
  await child(page); await serveAudio(page, { seconds: 0.5 }); await page.goto('#/learn/114?from=1&to=1');
  await page.getByRole('button', { name: 'Repeat' }).click(); await page.waitForTimeout(400); await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByText('Your turn')).toBeVisible(); await expect(page.getByRole('img', { name: 'Play 3 of 3' })).toBeVisible({ timeout: 10_000 });
});
test('pausing on a slow connection stops the ayah from starting later', async ({ page }) => {
  await child(page); const a = await serveAudio(page, { seconds: 3 }); await page.route(/verses\.quran\.com/, async (r) => { await new Promise((x) => setTimeout(x, 1500)); await r.fallback(); }); await page.goto('#/surah/112');
  await page.getByRole('button', { name: 'Play from ayah 2' }).click(); await page.getByRole('button', { name: 'Pause', exact: true }).click(); await page.waitForTimeout(2200); await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Play', exact: true }).click(); await expect(page.getByRole('slider', { name: 'Position in ayah' })).not.toHaveValue('0', { timeout: 6000 }); expect(a.asked.length).toBeGreaterThan(0);
});
