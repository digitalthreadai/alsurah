import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { WORLDS } from '@/components/worlds/data';

const dir = 'public/worlds';
describe.each(WORLDS.map((w) => w.id))('%s', (id) => {
  it.each(['tall', 'wide'])('has all 114 surahs in the %s picture, inside the part every screen shows', (shape) => {
    const plan = JSON.parse(readFileSync(`${dir}/${id}-${shape}-plan.json`, 'utf8')), keys = Object.keys(plan.spots).map(Number).sort((a, b) => a - b);
    expect(keys).toEqual(Array.from({ length: 114 }, (_, i) => i + 1));
    for (const n of keys) { const [x, y, rx, ry] = plan.spots[n]; expect(rx, `${n}`).toBeGreaterThan(0); expect(ry, `${n}`).toBeGreaterThan(0); expect(x - rx, `surah ${n} left`).toBeGreaterThan(0.035); expect(x + rx, `surah ${n} right`).toBeLessThan(0.965); expect(y, `surah ${n} height`).toBeGreaterThan(0.04); expect(y, `surah ${n} height`).toBeLessThan(0.96); }
    for (const part of ['night.webp', 'lit.webp', 'id.png']) expect(statSync(`${dir}/${id}-${shape}-${part}`).size, part).toBeLessThan(1_600_000);
  });
  it('has a picture for the chooser', () => expect(existsSync(`${dir}/${id}-thumb.webp`)).toBe(true));
});
