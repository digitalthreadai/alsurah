import { expect, test } from '@playwright/test';
import { child, serveAudio } from './helpers';
test('a child can finish the lesson when the coach cannot be downloaded', async ({ page }) => {
  await child(page, { ayahs: { '114:1': { box: 1, due: '2020-01-01', right: 1, wrong: 0, last: '2020-01-01' } } }); await serveAudio(page); await page.route(/tilawa\.dev/, (r) => r.abort());
  await page.goto('#/learn/114?from=1&to=1'); await page.getByRole('button', { name: 'Recite to the coach' }).click(); await expect(page.getByRole('alert')).toContainText('could not be downloaded', { timeout: 20_000 });
  await page.getByRole('button', { name: 'Show and check' }).click(); await page.getByRole('button', { name: 'Got it' }).click(); await expect(page.getByRole('heading', { name: 'Masha’Allah!' })).toBeVisible();
});
test('records and plays back without sending anything', async ({ page, context }) => {
  await context.grantPermissions(['microphone']); await child(page, { ayahs: { '114:1': { box: 1, due: '2020-01-01', right: 1, wrong: 0, last: '2020-01-01' } } });
  await page.goto('#/learn/114?from=1&to=1'); await page.waitForLoadState('networkidle'); const sent: string[] = []; page.on('request', (r) => { if (!r.url().startsWith('blob:')) sent.push(`${r.method()} ${r.url()}`); });
  await page.getByRole('button', { name: 'Record myself' }).click(); await page.waitForTimeout(900); await page.getByRole('button', { name: 'Stop', exact: true }).click(); await page.getByRole('button', { name: 'Play my recording' }).click(); await expect(page.getByRole('button', { name: 'Pause my recording' })).toBeVisible(); expect(sent).toEqual([]);
});
