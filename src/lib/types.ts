export interface SurahMeta {
  n: number; ar: string; en: string; formal: string; meaning: string;
  type: 'Makki' | 'Madani'; ayahs: number; words: number; juz: number; page: number;
  /** The unnumbered basmalah is printed before ayah 1. */
  bismillah: boolean;
  /** Number of the first ayah counted through the whole Quran. */
  first: number;
}
export interface Ayah {
  n: number;
  /** Words exactly as printed in the mushaf, stop signs included. */
  w: string[];
  /** Plain modern spelling, used for search only and never displayed as Quran text. */
  i: string[];
  e: string; y: string; t?: string;
  p: number; j: number; sajdah?: boolean;
}
export interface SurahText { n: number; ayahs: Ayah[] }

export type Glaze = 'cobalt' | 'turquoise' | 'saffron' | 'pomegranate' | 'leaf' | 'plum';
export type Grade = 'again' | 'hard' | 'good';

/** Spaced-repetition state of one ayah or one memorised surah. */
export interface Card { box: number; due: string; right: number; wrong: number; last: string }
export interface Memorised extends Card { at: string; by: 'self' | 'adult' | 'import' }

export interface Homework {
  id: string; className: string; teacher: string; surah: number; from: number; to: number;
  due: string; note: string; done?: string;
}
export interface DayLog { learned: number; revised: number; right: number; asked: number }

export interface Profile {
  id: string; name: string; glaze: Glaze; created: string;
  /** New ayahs the child aims for each day. */
  pace: number;
  /** Learning route: from An-Nas upwards, from Al-Baqarah onwards, or shortest first. */
  route: 'end' | 'start' | 'short';
  ayahs: Record<string, Card>;
  memorised: Record<number, Memorised>;
  homework: Homework[];
  log: Record<string, DayLog>;
  /** The place where this child's progress is shown. Unset until they choose. */
  world?: 'dome' | 'lamps' | 'library' | 'tiles';
}

export interface Settings {
  reciter: string; speed: number; translation: 'sahih' | 'yusufali' | 'off'; translit: boolean;
  arabicSize: number; theme: 'light' | 'dark' | 'auto';
}

export interface LessonRecord { id: string; date: string; surah: number; from: number; to: number; grade: Grade; mistakes: number; note: string }
export interface Student {
  id: string; name: string; glaze: Glaze; records: LessonRecord[]; present: string[];
  shared?: ProgressSnapshot;
}
export interface Classroom {
  id: string; name: string; teacher: string; school: string; students: Student[];
  homework: Omit<Homework, 'done'>[]; created: string;
}
export interface ProgressSnapshot {
  name: string; memorised: number[]; learning: Record<number, number>; week: number; streak: number; date: string;
}
