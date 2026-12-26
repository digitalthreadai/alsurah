import { surahMeta } from './quran';
import type { Classroom, Student } from './types';
/** Quotes a cell, and stops spreadsheet apps from running a name that starts like a formula. */
export const cell = (v: string | number) => { const s = String(v); return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
export const rangeText = (r: { surah: number; from: number; to: number }) => `${surahMeta(r.surah).en} ${r.from}${r.to > r.from ? `–${r.to}` : ''}`;
export const GRADE_TEXT = { again: 'Not yet', hard: 'Almost', good: 'Got it' } as const;
export const surahsHeard = (s: Student) => new Set([...(s.shared?.memorised ?? []), ...s.records.filter((r) => r.grade === 'good' && r.from === 1 && r.to === surahMeta(r.surah).ayahs).map((r) => r.surah)]);
export function classCsv(c: Classroom): string {
  const rows: (string | number)[][] = [['Student', 'Date', 'Surah', 'From ayah', 'To ayah', 'Result', 'Mistakes', 'Note']];
  for (const s of c.students) { if (!s.records.length) rows.push([s.name, '', '', '', '', '', '', '']); for (const r of s.records) rows.push([s.name, r.date, surahMeta(r.surah).en, r.from, r.to, GRADE_TEXT[r.grade], r.mistakes, r.note]); }
  return '\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n');
}
