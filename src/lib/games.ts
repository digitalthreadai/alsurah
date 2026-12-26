import { ayahKey, surahMeta } from './quran';
import type { Ayah, Profile, SurahText } from './types';

export const shuffle = <T,>(a: readonly T[], rnd = Math.random): T[] => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j]!, r[i]!]; } return r; };
const STARTERS = [112, 114, 1, 113, 109, 107];
/** Surahs a game can use: ones the child has met, or the best-known short ones to begin with. */
export function gameSurahs(p: Profile, minAyahs = 4): number[] {
  const met = [...new Set([...Object.keys(p.memorised).map(Number), ...Object.keys(p.ayahs).map((k) => Number(k.split(':')[0]))])].filter((s) => surahMeta(s).ayahs >= minAyahs && surahMeta(s).ayahs <= 60);
  return met.length >= 2 ? met : [...new Set([...met, ...STARTERS])];
}
const same = (a: Ayah, b: Ayah) => a.i.join(' ') === b.i.join(' ');
export interface NextQ { prompt: Ayah; answer: Ayah; options: Ayah[] }
/** "What comes next?" Skips ayahs whose wording repeats, where more than one answer would be right. */
export function nextQuestions(t: SurahText, count = 5, rnd = Math.random): NextQ[] {
  const usable = t.ayahs.slice(0, -1).filter((a) => t.ayahs.filter((x) => same(x, a)).length === 1);
  return shuffle(usable, rnd).slice(0, count).flatMap((prompt) => {
    const answer = t.ayahs[prompt.n]!, others: Ayah[] = [];
    for (const a of shuffle(t.ayahs, rnd)) if (!same(a, answer) && !same(a, prompt) && !others.some((o) => same(o, a))) others.push(a);
    return others.length < 2 ? [] : [{ prompt, answer, options: shuffle([answer, ...others.slice(0, 2)], rnd) }];
  });
}
export interface GapQ { ayah: Ayah; index: number; options: { word: string; right: boolean }[] }
/** "Missing word". Wrong choices are real words from the same surah and never the same word in another form of printing. */
export function gapQuestions(t: SurahText, count = 5, rnd = Math.random): GapQ[] {
  const pool = t.ayahs.flatMap((a) => a.w.map((word, i) => ({ word, plain: a.i[i]! })));
  return shuffle(t.ayahs.filter((a) => a.w.length >= 3), rnd).slice(0, count).flatMap((ayah) => {
    const index = Math.floor(rnd() * ayah.w.length), plain = ayah.i[index]!, seen = new Set([plain]), wrong: string[] = [];
    for (const x of shuffle(pool, rnd)) if (!seen.has(x.plain) && wrong.length < 3) { seen.add(x.plain); wrong.push(x.word); }
    return wrong.length < 2 ? [] : [{ ayah, index, options: shuffle([{ word: ayah.w[index]!, right: true }, ...wrong.map((word) => ({ word, right: false }))], rnd) }];
  });
}
/** "In order": up to five ayahs in a row. */
export function orderRound(t: SurahText, rnd = Math.random): { from: number; ayahs: Ayah[]; mixed: Ayah[] } {
  const size = Math.min(5, t.ayahs.length), start = Math.floor(rnd() * (t.ayahs.length - size + 1)), ayahs = t.ayahs.slice(start, start + size);
  let mixed = shuffle(ayahs, rnd);
  if (mixed.every((a, i) => a === ayahs[i])) mixed = [...mixed.slice(1), mixed[0]!];
  return { from: start + 1, ayahs, mixed };
}
export const known = (p: Profile, s: number, a: number) => !!p.memorised[s] || (p.ayahs[ayahKey(s, a)]?.box ?? 0) > 0;
