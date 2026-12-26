/**
 * Homework and progress travel inside the link itself, after the # sign. Browsers do not send that part to
 * any server, so a child's name and progress are only ever seen by the person who is given the link.
 */
import { isDay } from './date';
import { isSurah, surahMeta } from './quran';
import type { Homework, ProgressSnapshot } from './types';

const enc = (o: unknown) => { let s = ''; for (const b of new TextEncoder().encode(JSON.stringify(o))) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const dec = (s: string): unknown => { try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))); } catch { return null; } };
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
const appUrl = () => location.href.split('#')[0]!;

export const encodeHomework = (h: Omit<Homework, 'done'>) => enc([1, h.id, h.className, h.teacher, h.surah, h.from, h.to, h.due, h.note]);
export const homeworkLink = (h: Omit<Homework, 'done'>) => `${appUrl()}#/homework/${encodeHomework(h)}`;
export function decodeHomework(code: string): Homework | null {
  const a = dec(code);
  if (!Array.isArray(a) || a[0] !== 1) return null;
  const [, id, className, teacher, surah, from, to, due, note] = a as unknown[];
  if (!isSurah(surah) || !Number.isInteger(from) || !Number.isInteger(to) || !isDay(due) || typeof id !== 'string' || !id) return null;
  const f = from as number, t = to as number;
  if (f < 1 || t < f || t > surahMeta(surah).ayahs) return null;
  return { id: id.slice(0, 40), className: text(className, 60), teacher: text(teacher, 60), surah, from: f, to: t, due, note: text(note, 280) };
}

export const encodeProgress = (s: ProgressSnapshot) => enc([1, s.name, s.memorised, s.learning, s.week, s.streak, s.date]);
export const progressLink = (s: ProgressSnapshot) => `${appUrl()}#/progress/${encodeProgress(s)}`;
export function decodeProgress(code: string): ProgressSnapshot | null {
  const a = dec(code);
  if (!Array.isArray(a) || a[0] !== 1) return null;
  const [, name, memorised, learning, week, streak, date] = a as unknown[];
  if (typeof name !== 'string' || !name.trim() || !Array.isArray(memorised) || !memorised.every(isSurah) || !isDay(date)) return null;
  const clean: Record<number, number> = {};
  if (learning && typeof learning === 'object') for (const [k, v] of Object.entries(learning)) { const s = Number(k); if (isSurah(s) && Number.isInteger(v) && v > 0 && v <= surahMeta(s).ayahs) clean[s] = v as number; }
  const count = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 ? Math.min(v as number, 9999) : 0);
  return { name: name.trim().slice(0, 40), memorised: [...new Set(memorised as number[])], learning: clean, week: count(week), streak: count(streak), date };
}
/** Accepts a full link or the bare code, as pasted by a teacher. */
export const codeFrom = (s: string) => s.trim().split('/').pop() ?? '';
