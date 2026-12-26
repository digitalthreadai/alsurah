import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import checksums from '@/data/checksums.json';
import { pad3, searchSurahs, SURAHS } from '@/lib/quran';
import type { SurahText } from '@/lib/types';
const raw = (n: number) => readFileSync(`public/data/surah/${pad3(n)}.json`, 'utf8');
const all = SURAHS.map((s) => JSON.parse(raw(s.n)) as SurahText);

describe('bundled Quran data', () => {
  it('has 114 surahs and 6236 ayahs, numbered without gaps', () => {
    expect(SURAHS).toHaveLength(114);
    expect(SURAHS.map((s) => s.n)).toEqual(Array.from({ length: 114 }, (_, i) => i + 1));
    expect(all.reduce((t, s) => t + s.ayahs.length, 0)).toBe(6236);
    all.forEach((s, i) => { expect(s.n).toBe(i + 1); expect(s.ayahs.map((a) => a.n)).toEqual(Array.from({ length: SURAHS[i]!.ayahs }, (_, k) => k + 1)); });
  });
  it('is byte for byte what was imported', () => { for (const s of SURAHS) expect(createHash('sha256').update(raw(s.n)).digest('hex'), `surah ${s.n}`).toBe((checksums as Record<string, string>)[`${pad3(s.n)}.json`]); });
  it('has Arabic and both translations for every ayah', () => {
    for (const s of all) for (const a of s.ayahs) {
      const at = `${s.n}:${a.n}`;
      expect(a.w.length, at).toBeGreaterThan(0); expect(a.i.length, at).toBe(a.w.length);
      expect(a.w.every((w) => /[\u0621-\u064a\u0671]/.test(w) && !/[A-Za-z0-9<>&]/.test(w)), at).toBe(true);
      expect(a.e.trim().length, at).toBeGreaterThan(1); expect(a.y.trim().length, at).toBeGreaterThan(1);
      expect(/[<>]|&\w+;|\ufffd/.test(a.e + a.y + (a.t ?? '')), at).toBe(false);
    }
  });
  it('covers 604 pages and 30 juz in order', () => {
    const pages = all.flatMap((s) => s.ayahs.map((a) => a.p)), juz = all.flatMap((s) => s.ayahs.map((a) => a.j));
    expect(Math.max(...pages)).toBe(604); expect(new Set(juz).size).toBe(30);
    expect(pages.every((p, i) => !i || p >= pages[i - 1]!)).toBe(true); expect(juz.every((p, i) => !i || p >= juz[i - 1]!)).toBe(true);
  });
  it('marks the basmalah on every surah except Al-Fatihah and At-Tawbah', () => expect(SURAHS.filter((s) => !s.bismillah).map((s) => s.n)).toEqual([1, 9]));
  it('ships the publisher’s font unmodified', () => expect(createHash('sha256').update(readFileSync('public/fonts/UthmanicHafs.ttf')).digest('hex')).toBe('5c47602425fb4190327ab9e1a2e8ed2f53dceaf595d8ccc29ac32b8b209ad398'));
});
describe('surah search', () => {
  it.each([['ikhlas', 112], ['Fatiha', 1], ['yasin', 36], ['الناس', 114], ['kahf', 18], ['elephant', 105], ['67', 67]])('finds %s', (q, n) => expect(searchSurahs(q).map((s) => s.n)).toContain(n));
});
describe('reading help and word timings', () => {
  it('shows a transliteration only where it matches the Arabic sound by sound', async () => {
    const { arabicTokens, latinTokens, mismatch } = await import('../../scripts/check-transliteration.mjs'), withheld = new Set<string>(JSON.parse(readFileSync('scripts/sources/transliteration-withheld.json', 'utf8')));
    let shown = 0;
    for (const s of all) for (const a of s.ayahs) { expect(!a.t, `${s.n}:${a.n}`).toBe(withheld.has(`${s.n}:${a.n}`)); if (a.t) { shown++; expect(mismatch(arabicTokens(a.w), latinTokens(a.t)), `${s.n}:${a.n} ${a.t}`).toBe(0); } }
    expect(shown).toBe(5529);
    // The checker itself: these published lines are wrong and must be caught.
    const ar = (n: number, k: number) => arabicTokens(all[n - 1]!.ayahs[k - 1]!.w);
    for (const [n, k, t] of [[1, 5, "Iyyaaka na'budu wa lyyaaka nasta'een"], [20, 8, "Allaahu laaa ilasha illaa Huwa lahul Asmaaa'ul Husnaa"], [37, 60, "Inna haazaa falya'ma lil'aamiloon"], [112, 1, 'Qul huwal laahu ahal']] as const) expect(mismatch(ar(n, k), latinTokens(t)), t).toBeGreaterThan(0);
  });
  it('times words in order, one for each printed word', () => {
    for (const s of all) { const t = JSON.parse(readFileSync(`public/data/timing/alafasy/${pad3(s.n)}.json`, 'utf8')) as Record<string, [number, number][]>; for (const a of s.ayahs) { const w = t[a.n]; if (w) { expect(w.length, `${s.n}:${a.n}`).toBe(a.w.length); expect(w.every(([x, y], i) => y > x && (!i || x >= w[i - 1]![0]))).toBe(true); } } }
  });
});
