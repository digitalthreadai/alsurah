import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { addDays, day } from '@/lib/date';
import { learnedAyahs, newCard, review, streak } from '@/lib/plan';
import { ayahKey, isSurah, SURAHS, surahMeta } from '@/lib/quran';
import type { Classroom, DayLog, Glaze, Grade, Homework, LessonRecord, Profile, ProgressSnapshot, Settings, Student } from '@/lib/types';

export const STORE_KEY = 'alsurah.v2';
export const uid = () => (crypto.randomUUID?.() ?? `${Date.now()}${Math.random()}`).replace(/\W/g, '').slice(0, 12);
export const GLAZES: Glaze[] = ['cobalt', 'turquoise', 'saffron', 'pomegranate', 'leaf', 'plum'];
const emptyLog = (): DayLog => ({ learned: 0, revised: 0, right: 0, asked: 0 });

interface AppState {
  profiles: Profile[]; active: string | null; settings: Settings; classes: Classroom[];
  addProfile(p: Pick<Profile, 'name' | 'glaze' | 'pace' | 'route' | 'world'> & { memorised?: number[] }): string;
  editProfile(id: string, patch: Partial<Pick<Profile, 'name' | 'glaze' | 'pace' | 'route' | 'world'>>): void;
  removeProfile(id: string): void;
  select(id: string | null): void;
  gradeAyah(surah: number, ayah: number, grade: Grade): void;
  setMemorised(surah: number, on: boolean, by?: 'self' | 'adult' | 'import'): void;
  reviewSurah(surah: number, grade: Grade): void;
  logPractice(right: number, asked: number): void;
  addHomework(h: Homework, profile: string): void;
  finishHomework(id: string): void;
  set(patch: Partial<Settings>): void;
  addClass(c: Pick<Classroom, 'name' | 'teacher' | 'school'>): string;
  editClass(id: string, patch: Partial<Pick<Classroom, 'name' | 'teacher' | 'school'>>): void;
  removeClass(id: string): void;
  addStudents(classId: string, names: string[]): void;
  removeStudent(classId: string, id: string): void;
  togglePresent(classId: string, id: string, date: string): void;
  addRecord(classId: string, id: string, r: Omit<LessonRecord, 'id'>): void;
  removeRecord(classId: string, id: string, record: string): void;
  setHomework(classId: string, h: Omit<Homework, 'done' | 'id' | 'className' | 'teacher'>): Omit<Homework, 'done'>;
  attachProgress(classId: string, studentId: string | null, s: ProgressSnapshot): void;
  restore(data: Pick<AppState, 'profiles' | 'active' | 'settings' | 'classes'>): void;
}

export const DEFAULT_SETTINGS: Settings = { reciter: 'alafasy', speed: 1, translation: 'sahih', translit: true, arabicSize: 34, theme: 'light' };

export const useApp = create<AppState>()(persist((set, get) => {
  const patchActive = (fn: (p: Profile) => Profile) => set((s) => ({ profiles: s.profiles.map((p) => (p.id === s.active ? fn(p) : p)) }));
  const patchClass = (id: string, fn: (c: Classroom) => Classroom) => set((s) => ({ classes: s.classes.map((c) => (c.id === id ? fn(c) : c)) }));
  const patchStudent = (classId: string, id: string, fn: (s: Student) => Student) => patchClass(classId, (c) => ({ ...c, students: c.students.map((s) => (s.id === id ? fn(s) : s)) }));
  const bump = (p: Profile, add: Partial<DayLog>): Profile['log'] => {
    const t = day(), l = { ...(p.log[t] ?? emptyLog()) };
    for (const k of Object.keys(add) as (keyof DayLog)[]) l[k] += add[k] ?? 0;
    return { ...p.log, [t]: l };
  };
  return {
    profiles: [], active: null, settings: DEFAULT_SETTINGS, classes: [],
    addProfile({ memorised = [], ...p }) {
      const id = uid(), today = day();
      const profile: Profile = { ...p, name: p.name.trim().slice(0, 40), id, created: today, ayahs: {}, memorised: {}, homework: [], log: {} };
      // Spread the first revision of earlier surahs over the coming days instead of asking for all of them at once.
      memorised.filter(isSurah).forEach((s, i) => { profile.memorised[s] = { box: 4, due: addDays(today, 1 + Math.floor(i / 2)), right: 0, wrong: 0, last: today, at: today, by: 'import' }; });
      set((s) => ({ profiles: [...s.profiles, profile], active: id }));
      return id;
    },
    editProfile: (id, patch) => set((s) => ({ profiles: s.profiles.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),
    removeProfile: (id) => set((s) => { const profiles = s.profiles.filter((p) => p.id !== id); return { profiles, active: s.active === id ? (profiles[0]?.id ?? null) : s.active }; }),
    select: (active) => set({ active }),
    gradeAyah: (surah, ayah, grade) => patchActive((p) => {
      const key = ayahKey(surah, ayah), before = p.ayahs[key], first = (before?.box ?? 0) === 0;
      const next: Profile = { ...p, ayahs: { ...p.ayahs, [key]: review(before ?? newCard(), grade) }, log: bump(p, { learned: first && grade !== 'again' ? 1 : 0, revised: first ? 0 : 1, right: grade === 'good' ? 1 : 0, asked: 1 }) };
      if (!next.memorised[surah] && learnedAyahs(next, surah) === surahMeta(surah).ayahs) next.memorised = { ...next.memorised, [surah]: { ...newCard(), box: 1, due: addDays(day(), 1), at: day(), by: 'self' } };
      return next;
    }),
    setMemorised: (surah, on, by = 'adult') => patchActive((p) => {
      const memorised = { ...p.memorised };
      if (on) memorised[surah] = { ...newCard(), box: 3, due: addDays(day(), 3), at: day(), by };
      else {
        delete memorised[surah];
        const ayahs = Object.fromEntries(Object.entries(p.ayahs).filter(([k]) => !k.startsWith(`${surah}:`)));
        return { ...p, memorised, ayahs };
      }
      return { ...p, memorised };
    }),
    reviewSurah: (surah, grade) => patchActive((p) => {
      const m = p.memorised[surah];
      return m ? { ...p, memorised: { ...p.memorised, [surah]: { ...m, ...review(m, grade) } }, log: bump(p, { revised: surahMeta(surah).ayahs, right: grade === 'good' ? 1 : 0, asked: 1 }) } : p;
    }),
    logPractice: (right, asked) => patchActive((p) => ({ ...p, log: bump(p, { right, asked }) })),
    addHomework: (h, profile) => set((s) => ({ active: profile, profiles: s.profiles.map((p) => (p.id === profile && !p.homework.some((x) => x.id === h.id) ? { ...p, homework: [...p.homework, h] } : p)) })),
    finishHomework: (id) => patchActive((p) => ({ ...p, homework: p.homework.map((h) => (h.id === id ? { ...h, done: day() } : h)) })),
    set: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
    addClass(c) { const id = uid(); set((s) => ({ classes: [...s.classes, { ...c, id, created: day(), students: [], homework: [] }] })); return id; },
    editClass: (id, patch) => patchClass(id, (c) => ({ ...c, ...patch })),
    removeClass: (id) => set((s) => ({ classes: s.classes.filter((c) => c.id !== id) })),
    addStudents: (classId, names) => patchClass(classId, (c) => ({ ...c, students: [...c.students, ...names.map((n) => n.trim().slice(0, 40)).filter(Boolean).map((name, i) => ({ id: uid(), name, glaze: GLAZES[(c.students.length + i) % GLAZES.length]!, records: [], present: [] }))] })),
    removeStudent: (classId, id) => patchClass(classId, (c) => ({ ...c, students: c.students.filter((s) => s.id !== id) })),
    togglePresent: (classId, id, date) => patchStudent(classId, id, (s) => ({ ...s, present: s.present.includes(date) ? s.present.filter((d) => d !== date) : [...s.present, date].sort() })),
    addRecord: (classId, id, r) => patchStudent(classId, id, (s) => ({ ...s, records: [{ ...r, id: uid() }, ...s.records], present: s.present.includes(r.date) ? s.present : [...s.present, r.date].sort() })),
    removeRecord: (classId, id, record) => patchStudent(classId, id, (s) => ({ ...s, records: s.records.filter((r) => r.id !== record) })),
    setHomework(classId, h) {
      const c = get().classes.find((x) => x.id === classId)!;
      const hw = { ...h, id: uid(), className: c.name, teacher: c.teacher };
      patchClass(classId, (x) => ({ ...x, homework: [hw, ...x.homework] }));
      return hw;
    },
    attachProgress: (classId, studentId, shared) => patchClass(classId, (c) => studentId
      ? { ...c, students: c.students.map((s) => (s.id === studentId ? { ...s, shared } : s)) }
      : { ...c, students: [...c.students, { id: uid(), name: shared.name, glaze: GLAZES[c.students.length % GLAZES.length]!, records: [], present: [], shared }] }),
    restore: (data) => set(data),
  };
}, {
  name: STORE_KEY, version: 1, storage: createJSONStorage(() => localStorage),
  partialize: ({ profiles, active, settings, classes }) => ({ profiles, active, settings, classes }) as AppState,
}));

export const useProfile = () => useApp((s) => s.profiles.find((p) => p.id === s.active) ?? null);

/** Progress from the first version of this app, which stored one list of surah numbers on the device. */
export function legacyProgress(): { memorised: number[]; glaze: Glaze } | null {
  try {
    const list: unknown = JSON.parse(localStorage.getItem('ramadan_mem_v4') ?? 'null');
    if (!Array.isArray(list)) return null;
    const memorised = [...new Set(list.map(Number))].filter(isSurah);
    const theme: unknown = JSON.parse(localStorage.getItem('ramadan_theme_v4') ?? 'null');
    return memorised.length ? { memorised, glaze: theme === 'purple' ? 'plum' : theme === 'blue' ? 'cobalt' : 'leaf' } : null;
  } catch { return null; }
}

export function snapshot(p: Profile): ProgressSnapshot {
  const today = day(), learning: Record<number, number> = {};
  for (const s of SURAHS) if (!p.memorised[s.n]) { const n = learnedAyahs(p, s.n); if (n) learning[s.n] = n; }
  let week = 0;
  for (let i = 0; i < 7; i++) week += p.log[addDays(today, -i)]?.learned ?? 0;
  return { name: p.name, memorised: Object.keys(p.memorised).map(Number), learning, week, streak: streak(p), date: today };
}

export const exportBackup = () => { const { profiles, active, settings, classes } = useApp.getState(); return JSON.stringify({ app: 'alsurah', version: 1, saved: new Date().toISOString(), profiles, active, settings, classes }); };
export function readBackup(json: string): Pick<AppState, 'profiles' | 'active' | 'settings' | 'classes'> {
  const fail = () => { throw new Error('That file is not an Al Surah backup.'); };
  let d: Record<string, unknown> = {};
  try { d = JSON.parse(json) as Record<string, unknown>; } catch { fail(); }
  if (d?.app !== 'alsurah' || !Array.isArray(d.profiles) || !Array.isArray(d.classes)) fail();
  const okProfile = (p: Profile) => p && typeof p.id === 'string' && typeof p.name === 'string' && p.ayahs && p.memorised && Array.isArray(p.homework) && p.log;
  const okClass = (c: Classroom) => c && typeof c.id === 'string' && Array.isArray(c.students) && Array.isArray(c.homework);
  if (!(d.profiles as Profile[]).every(okProfile) || !(d.classes as Classroom[]).every(okClass)) fail();
  return { profiles: d.profiles as Profile[], classes: d.classes as Classroom[], active: typeof d.active === 'string' ? d.active : null, settings: { ...DEFAULT_SETTINGS, ...(d.settings as Partial<Settings>) } };
}
