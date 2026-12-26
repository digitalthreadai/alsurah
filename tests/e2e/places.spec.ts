import { expect, test, type Page } from '@playwright/test';
import { child, saved } from './helpers';

const ready = (page: Page) => expect(page.locator('canvas[data-ready=true]')).toBeVisible({ timeout: 30_000 });
/** Average brightness of a small patch of the picture, 0 to 255. */
const glow = async (page: Page, x: number, y: number, r = 6) => {
  const png = (await page.screenshot({ clip: { x: x - r, y: y - r, width: r * 2, height: r * 2 } })).toString('base64');
  return page.evaluate(async (b) => { const i = new Image(); i.src = `data:image/png;base64,${b}`; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d')!; g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let s = 0; for (let k = 0; k < d.length; k += 4) s += (d[k]! + d[k + 1]! + d[k + 2]!) / 3; return s / (d.length / 4); }, png);
};

for (const place of ['Dome', 'Lamps', 'Library'] as const) {
  test(`chooses the ${place.toLowerCase()}, visits surahs in it, and remembers the choice`, async ({ page }) => {
    const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message));
    await child(page); await page.goto('#/wall');
    await page.getByRole('button', { name: place, exact: true }).click(); await ready(page);
    expect((await saved(page)).profiles[0].world).toBe(place.toLowerCase());
    await page.getByRole('button', { name: 'Visit each surah' }).click();
    await expect(page.getByRole('region', { name: 'Al-Fatihah' })).toBeVisible();
    await page.getByRole('button', { name: 'Next surah along' }).click(); await expect(page.getByRole('region', { name: 'An-Nas' })).toBeVisible();
    await page.getByRole('button', { name: 'Previous surah along' }).click(); await page.getByRole('link', { name: 'Open' }).click(); await expect(page).toHaveURL(/surah\/1$/);
    await page.goto('#/wall'); await ready(page); expect(errors).toEqual([]);
  });
}
test('a memorized surah is lit and the rest are not', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await child(page, { world: 'lamps' }); await page.goto('#/wall'); await ready(page); await page.waitForTimeout(400);
  const box = (await page.locator('canvas').boundingBox())!;
  // Find lamps by touching the picture, the way a child would, then compare how bright they are.
  const at = async (name: string) => { for (let y = 0.08; y < 0.62; y += 0.03) for (let x = 0.06; x < 0.96; x += 0.035) { const n = await page.evaluate(([cx, cy]) => (document.querySelector('canvas') as HTMLCanvasElement & { hit?: (x: number, y: number) => number | null }).hit?.(cx!, cy!) ?? null, [box.x + x * box.width, box.y + y * box.height]); if (String(n) === name) return { x: box.x + x * box.width, y: box.y + y * box.height }; } throw new Error(`lamp ${name} not found`); };
  const known = await at('1'), other = await at('114');
  expect(await glow(page, known.x, known.y)).toBeGreaterThan((await glow(page, other.x, other.y)) * 1.5);
  await page.mouse.click(other.x, other.y); await expect(page.getByRole('region', { name: 'An-Nas' })).toBeVisible();
});
test('simple tiles work without any 3D graphics', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = (() => null) as never; }); await child(page); await page.goto('#/wall');
  await expect(page.getByRole('heading', { name: 'Progress' })).toBeVisible(); await expect(page.locator('.wall .tile')).toHaveCount(114);
});
test('falls back to tiles when the pictures cannot be fetched', async ({ page }) => {
  await page.route('**/worlds/**', (r) => r.abort()); await child(page, { world: 'dome' }); await page.goto('#/wall'); await expect(page.locator('.wall .tile')).toHaveCount(114);
});
test('the landing page fills up on its own and shows each place', async ({ page }) => {
  await page.goto('#/'); await ready(page); await expect(page.getByRole('heading', { level: 1 })).toContainText('Light a lamp.');
  await page.getByRole('button', { name: 'Library' }).click(); await expect(page.getByRole('heading', { level: 1 })).toContainText('Bind a book.'); await ready(page);
  await page.getByRole('link', { name: 'Start learning' }).click(); await expect(page).toHaveURL(/start$/);
});
