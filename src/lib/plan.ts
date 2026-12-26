import { addDays, day, daysBetween } from './date';
import { ayahKey, SURAHS, surahMeta } from './quran';
import type { Card, Grade, Homework, Profile } from './types';

/** Days until the next revision for each box. Early gaps are short on purpose: children forget fast at first. */
export const GAPS = [0, 1, 2, 4, 7, 14, 30, 60] as const;
const TOP = GAPS.length - 1;

export const newCard = (today = day()): Card => ({ box: 0, due: today, right: 0, wrong: 0, last: today });
export function review(card: Card, grade: Grade, today = day()): Card {
  const box = grade === 'good' ? Math.min(card.box + 1, TOP) : grade === 'hard' ? Math.max(1, card.box) : Math.max(0, Math.min(card.box - 2, 1));
  const gap = grade === 'hard' ? Math.max(1, Math.round(GAPS[box]! / 2)) : GAPS[box]!;
  return { box, due: addDays(today, gap), last: today, right: card.right + (grade === 'good' ? 1 : 0), wrong: card.wrong + (grade === 'again' ? 1 : 0) };
}

export type SurahStatus = 'new' | 'learning' | 'memorised' | 'fading';
/** An ayah counts as learned once it has been recited correctly at least once. */
export const learnedAyahs = (p: Profile, s: number): number => {
  if (p.memorised[s]) return surahMeta(s).ayahs;
  let n = 0;
  for (let a = 1; a <= surahMeta(s).ayahs; a++) if ((p.ayahs[ayahKey(s, a)]?.box ?? 0) > 0) n++;
  return n;
};
export function surahStatus(p: Profile, s: number, today = day()): SurahStatus {
  const m = p.memorised[s];
  if (m) return daysBetween(m.due, today) > 7 ? 'fading' : 'memorised';
  for (let a = 1; a <= surahMeta(s).ayahs; a++) if (p.ayahs[ayahKey(s, a)]) return 'learning';
  return 'new';
}

export function routeOrder(route: Profile['route']): number[] {
  const all = SURAHS.map((s) => s.n);
  if (route === 'start') return all;
  if (route === 'short') return [...SURAHS].sort((a, b) => a.words - b.words || b.n - a.n).map((s) => s.n);
  return [1, ...all.filter((n) => n !== 1).reverse()];
}

/** The surah to work on: homework first, then one already started, then the next on the child's route. */
export function currentSurah(p: Profile): number | null {
  const order = routeOrder(p.route);
  const open = order.filter((n) => !p.memorised[n]);
  return open.find((n) => surahStatus(p, n) === 'learning') ?? open[0] ?? null;
}

/** Share of recent answers that were right, over the last seven days with any answers. Null without enough evidence. */
export function recentAccuracy(p: Profile, today = day()): number | null {
  let right = 0, asked = 0;
  for (let i = 0; i < 7; i++) { const l = p.log[addDays(today, -i)]; if (l) { right += l.right; asked += l.asked; } }
  return asked >= 6 ? right / asked : null;
}

export interface Plan {
  homework: Homework[];
  fresh: { surah: number; from: number; to: number; why: string } | null;
  /** Ayahs in unfinished surahs that are due again, hardest first. */
  recent: { surah: number; ayah: number }[];
  /** Whole memorised surahs that are due, most overdue first. */
  older: number[];
  minutes: number;
}

export function buildPlan(p: Profile, today = day()): Plan {
  const homework = p.homework.filter((h) => !h.done).sort((a, b) => a.due.localeCompare(b.due));

  const recent = Object.entries(p.ayahs)
    .filter(([k, c]) => c.due <= today && !(c.last === today && c.box > 0) && !p.memorised[Number(k.split(':')[0])])
    .sort(([, a], [, b]) => b.wrong - b.right - (a.wrong - a.right) || a.due.localeCompare(b.due))
    .slice(0, 12)
    .map(([k]) => { const [surah, ayah] = k.split(':').map(Number) as [number, number]; return { surah, ayah }; });

  const older = Object.entries(p.memorised)
    .filter(([, m]) => m.due <= today && m.last !== today)
    .sort(([, a], [, b]) => a.due.localeCompare(b.due) || b.wrong - a.wrong)
    .map(([s]) => Number(s));
  // Keep the day short: at most three surahs, and stop once about 120 words are queued.
  const olderToday: number[] = [];
  let words = 0;
  for (const s of older) { if (olderToday.length >= 3 || (olderToday.length && words + surahMeta(s).words > 120)) break; olderToday.push(s); words += surahMeta(s).words; }

  let fresh: Plan['fresh'] = null;
  const surah = currentSurah(p);
  const learnedToday = p.log[today]?.learned ?? 0;
  if (surah && learnedToday < p.pace) {
    const total = surahMeta(surah).ayahs;
    let from = 1;
    while (from <= total && (p.ayahs[ayahKey(surah, from)]?.box ?? 0) > 0) from++;
    if (from <= total) {
      const accuracy = recentAccuracy(p, today);
      let count = p.pace - learnedToday, why = `Your goal is ${p.pace} new ${p.pace === 1 ? 'ayah' : 'ayahs'} a day.`;
      if (recent.length > 8) { count = 1; why = 'Lots to review today, so just one new ayah.'; }
      else if (accuracy !== null && accuracy < 0.7 && count > 1) { count = Math.max(1, Math.floor(count / 2)); why = 'A lighter day, so the last ayahs can settle in.'; }
      else if (accuracy !== null && accuracy >= 0.95 && total - from >= count) { count += 1; why = 'You have been remembering really well, so here is one extra.'; }
      fresh = { surah, from, to: Math.min(total, from + count - 1), why };
    }
  }
  // The teacher's homework already covers these ayahs, so do not ask for them twice.
  if (fresh && homework.some((h) => h.surah === fresh!.surah && h.from <= fresh!.from && h.to >= fresh!.to)) fresh = null;
  const minutes = Math.max(0, Math.round((fresh ? (fresh.to - fresh.from + 1) * 3 : 0) + recent.length * 0.5 + words / 60 + homework.length * 4));
  return { homework, fresh, recent, older: olderToday, minutes };
}

export function streak(p: Profile, today = day()): number {
  const active = (d: string) => { const l = p.log[d]; return !!l && l.learned + l.revised + l.asked > 0; };
  let d = active(today) ? today : addDays(today, -1), n = 0;
  while (active(d)) { n++; d = addDays(d, -1); }
  return n;
}

/** Ayahs the child keeps missing, for the "tricky ayahs" practice set. */
export const trickyAyahs = (p: Profile, limit = 10) =>
  Object.entries(p.ayahs).filter(([, c]) => c.wrong > 0 && c.box < 4)
    .sort(([, a], [, b]) => b.wrong / (b.right + b.wrong) - a.wrong / (a.right + a.wrong) || b.wrong - a.wrong)
    .slice(0, limit).map(([k]) => { const [surah, ayah] = k.split(':').map(Number) as [number, number]; return { surah, ayah }; });

export const ayahsMemorised = (p: Profile) => SURAHS.reduce((t, s) => t + learnedAyahs(p, s.n), 0);
