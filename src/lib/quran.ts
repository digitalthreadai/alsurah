import meta from '@/data/surahs.json';
import type { SurahMeta, SurahText } from './types';

export const SURAHS = meta as SurahMeta[];
export const surahMeta = (n: number): SurahMeta => {
  const s = SURAHS[n - 1];
  if (!s) throw new RangeError(`No surah ${n}`);
  return s;
};
export const isSurah = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 114;
export const pad3 = (n: number) => String(n).padStart(3, '0');
export const ayahKey = (s: number, a: number) => `${s}:${a}`;
export const toArabicDigits = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]!);
/** The end-of-ayah ornament with its number, as the mushaf prints it. */
export const ayahMark = (n: number) => `\u06DD${toArabicDigits(n)}`;

const cache = new Map<number, Promise<SurahText>>();
export function loadSurah(n: number): Promise<SurahText> {
  let hit = cache.get(n);
  if (!hit) {
    hit = fetch(`${import.meta.env.BASE_URL}data/surah/${pad3(n)}.json`).then(async (r) => {
      if (!r.ok) throw new Error(`Surah ${n} could not be loaded (${r.status})`);
      const text = (await r.json()) as SurahText;
      if (text.n !== n || text.ayahs.length !== surahMeta(n).ayahs) throw new Error(`Surah ${n} is incomplete`);
      return text;
    });
    hit.catch(() => cache.delete(n));
    cache.set(n, hit);
  }
  return hit;
}

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, '').replace(/[إأآٱ]/g, 'ا').toLowerCase().replace(/[^a-z0-9\u0621-\u064a]/g, '');
export function searchSurahs(q: string, list = SURAHS): SurahMeta[] {
  const f = fold(q);
  if (!f) return list;
  if (/^\d+$/.test(f)) return list.filter((s) => String(s.n).startsWith(f));
  const bare = (s: string) => fold(s).replace(/^(al|an|as|ash|at|ad|adh|az|ar)(?=.{3})/, '');
  return list.filter((s) => [s.en, s.formal, s.meaning, s.ar].some((x) => fold(x).includes(f) || bare(x).startsWith(f)));
}

export const JUZ_AMMA = SURAHS.filter((s) => s.n >= 78);
