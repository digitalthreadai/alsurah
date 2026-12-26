import { beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { addDays, day } from '@/lib/date';
import { buildPlan, currentSurah, learnedAyahs, newCard, recentAccuracy, review, routeOrder, streak, surahStatus } from '@/lib/plan';
import { codeFrom, decodeHomework, decodeProgress, encodeHomework, encodeProgress } from '@/lib/share';
import { gapQuestions, nextQuestions, orderRound } from '@/lib/games';
import { cell, classCsv } from '@/lib/report';
import { layout } from '@/lib/mosaic';
import { exportBackup, legacyProgress, readBackup, snapshot, useApp } from '@/store/app';
import { suggest } from '@/components/CoachPanel';
import { hiddenAt } from '@/pages/Learn';
import { SURAHS, pad3 } from '@/lib/quran';
import type { Profile, SurahText } from '@/lib/types';
import { spanMissed } from '@/lib/coach';
const text = (n: number) => JSON.parse(readFileSync(`public/data/surah/${pad3(n)}.json`, 'utf8')) as SurahText;
const T = day(), app = () => useApp.getState(), me = () => app().profiles.find((p) => p.id === app().active)!;
beforeEach(() => { localStorage.clear(); useApp.setState({ profiles: [], active: null, classes: [] }); });

describe('revision schedule', () => {
  it('spaces out right answers and pulls wrong ones back', () => {
    let c = newCard(T); const gaps: string[] = [];
    for (let i = 0; i < 4; i++) { c = review(c, 'good', T); gaps.push(c.due); }
    expect(gaps).toEqual([1, 2, 4, 7].map((n) => addDays(T, n)));
    expect(review(c, 'again', T).due <= addDays(T, 1)).toBe(true);
    expect(review(newCard(T), 'again', T).box).toBe(0);
  });
  it('starts at An-Nas after Al-Fatihah, and moves on when a surah is done', () => {
    app().addProfile({ name: 'A', glaze: 'leaf', pace: 2, route: 'end' });
    expect(currentSurah(me())).toBe(1); app().setMemorised(1, true); expect(currentSurah(me())).toBe(114);
    expect(buildPlan(me()).fresh).toMatchObject({ surah: 114, from: 1, to: 2 });
    app().gradeAyah(114, 1, 'good'); app().gradeAyah(114, 2, 'good');
    expect(buildPlan(me()).fresh).toBeNull(); expect(buildPlan(me(), addDays(T, 1)).fresh).toMatchObject({ surah: 114, from: 3 });
  });
  it('lights the tile when the last ayah is learned', () => {
    app().addProfile({ name: 'A', glaze: 'leaf', pace: 5, route: 'short' });
    [1, 2].forEach((a) => app().gradeAyah(108, a, 'good')); expect(surahStatus(me(), 108)).toBe('learning');
    app().gradeAyah(108, 3, 'again'); expect(surahStatus(me(), 108)).toBe('learning');
    app().gradeAyah(108, 3, 'good'); expect(surahStatus(me(), 108)).toBe('memorised'); expect(learnedAyahs(me(), 108)).toBe(3);
    expect(surahStatus(me(), 108, addDays(T, 30))).toBe('fading'); expect(buildPlan(me(), addDays(T, 30)).older).toContain(108);
  });
  it('lightens the day after a hard week and adds one after a strong week', () => {
    app().addProfile({ name: 'A', glaze: 'leaf', pace: 4, route: 'end', memorised: [1] });
    const y = addDays(T, -1), p = me(), log = (right: number) => ({ ...p, log: { [y]: { learned: 1, revised: 1, right, asked: 10 } } });
    const size = (q: typeof p) => { const f = buildPlan(q).fresh!; return f.to - f.from + 1; };
    expect(size(p)).toBe(4); expect(size(log(4))).toBe(2); expect(size(log(10))).toBe(5); expect(recentAccuracy(p)).toBeNull();
  });
  it('counts a streak that is still alive before today’s practice', () => {
    app().addProfile({ name: 'A', glaze: 'leaf', pace: 1, route: 'end' }); const on = { learned: 1, revised: 0, right: 1, asked: 1 };
    expect(streak({ ...me(), log: { [addDays(T, -1)]: on, [addDays(T, -2)]: on } })).toBe(2); expect(streak({ ...me(), log: { [addDays(T, -2)]: on } })).toBe(0);
  });
  it('covers all 114 surahs on every route', () => { for (const r of ['end', 'start', 'short'] as const) expect(new Set(routeOrder(r)).size).toBe(114); });
});
describe('homework and new ayahs', () => {
  const p: Profile = { id: 'h', name: 'Hana', glaze: 'leaf', created: '2026-01-01', pace: 2, route: 'end', ayahs: {}, memorised: { 1: { ...newCard(T), at: T, by: 'adult', due: addDays(T, 9) } }, homework: [], log: {} };
  const hw = (from: number, to: number, done = false) => ({ id: 'x', className: 'c', teacher: 't', surah: 114, from, to, due: '2099-01-01', note: '', ...(done ? { done: '2026-01-02' } : {}) }) as Profile['homework'][number];
  it('does not ask for the same ayahs twice', () => { expect(buildPlan({ ...p, homework: [hw(1, 3)] }).fresh).toBeNull(); expect(buildPlan({ ...p, homework: [hw(1, 3)] }).homework).toHaveLength(1); });
  it('still offers new ayahs the homework leaves out, or once it is done', () => { expect(buildPlan({ ...p, homework: [hw(4, 6)] }).fresh).toMatchObject({ surah: 114, from: 1, to: 2 }); expect(buildPlan({ ...p, homework: [hw(1, 3, true)] }).fresh).toMatchObject({ surah: 114, from: 1 }); });
});
describe('moving over from the first version', () => {
  it('keeps every memorised surah', () => {
    localStorage.setItem('ramadan_mem_v4', '["112","114",1,"999","x"]'); localStorage.setItem('ramadan_theme_v4', '"purple"');
    const old = legacyProgress()!; expect(old).toEqual({ memorised: [112, 114, 1], glaze: 'plum' });
    app().addProfile({ name: 'A', glaze: old.glaze, pace: 2, route: 'end', memorised: old.memorised }); expect(Object.keys(me().memorised).map(Number)).toEqual([1, 112, 114]);
  });
  it('ignores damaged data', () => { localStorage.setItem('ramadan_mem_v4', '{oops'); expect(legacyProgress()).toBeNull(); });
});
describe('links and backups', () => {
  const hw = { id: 'abc', className: 'Sunday “A” 🌙', teacher: 'أمل', surah: 112, from: 1, to: 4, due: addDays(T, 5), note: 'Listen twice' };
  it('round-trips homework, including Arabic', () => { const c = encodeHomework(hw); expect(c).toMatch(/^[\w-]+$/); expect(decodeHomework(c)).toEqual(hw); expect(codeFrom(`https://x.y/#/homework/${c} `)).toBe(c); });
  it.each([{ to: 5 }, { from: 0 }, { surah: 115 }, { due: '2026-13-40' }])('refuses homework with %o', (bad) => expect(decodeHomework(encodeHomework({ ...hw, ...bad }))).toBeNull());
  it('refuses damaged codes', () => { for (const c of ['', 'zzz', encodeHomework(hw).slice(0, 20)]) { expect(decodeHomework(c)).toBeNull(); expect(decodeProgress(c)).toBeNull(); } });
  it('round-trips progress for a child who knows the whole Quran, small enough for a QR code', () => {
    app().addProfile({ name: 'Zaynab', glaze: 'plum', pace: 2, route: 'end', memorised: SURAHS.map((s) => s.n) }); const s = snapshot(me()), code = encodeProgress(s);
    expect(decodeProgress(code)).toEqual(s); expect(code.length).toBeLessThan(2000);
  });
  it('restores a backup and refuses other files', () => {
    app().addProfile({ name: 'A', glaze: 'leaf', pace: 1, route: 'end' }); const file = exportBackup(); expect(readBackup(file).profiles[0]!.name).toBe('A');
    for (const f of ['', '[]', 'null', '{"app":"alsurah"}', '{"app":"alsurah","profiles":[{}],"classes":[]}']) expect(() => readBackup(f)).toThrow(/not an Al Surah backup/);
  });
  it('keeps spreadsheet formulas from running', () => {
    expect(cell('=1+1')).toBe(`"'=1+1"`); expect(cell('a"b')).toBe('"a""b"');
    const id = app().addClass({ name: 'C', teacher: '', school: '' }); app().addStudents(id, ['Ali', '  ', 'Sara']); expect(app().classes[0]!.students).toHaveLength(2); expect(classCsv(app().classes[0]!)).toContain('"Ali"');
  });
});
describe('games never misquote the Quran', () => {
  it('has exactly one right answer to every question in every surah', () => {
    for (const s of SURAHS) { const t = text(s.n);
      for (const q of gapQuestions(t, 8)) { expect(q.options.filter((o) => o.right)).toHaveLength(1); expect(q.options.find((o) => o.right)!.word).toBe(q.ayah.w[q.index]); expect(new Set(q.options.map((o) => o.word)).size).toBe(q.options.length); }
      for (const q of nextQuestions(t, 8)) { expect(q.answer.n).toBe(q.prompt.n + 1); expect(new Set(q.options.map((o) => o.i.join(' '))).size).toBe(q.options.length); }
      const r = orderRound(t); expect(r.mixed).not.toEqual(r.ayahs); expect([...r.mixed].sort((a, b) => a.n - b.n)).toEqual(r.ayahs); }
  });
});
describe('lesson helpers', () => {
  it('hides more words at each level and all of them at the end', () => { for (let n = 1; n < 40; n++) { const [a, b, c] = [1, 2, 3].map((l) => hiddenAt(n, l).size) as [number, number, number]; expect(a).toBeLessThanOrEqual(Math.max(b, 1)); expect(b).toBeLessThanOrEqual(c); expect(c).toBe(n); } });
  it('suggests nothing when the coach heard too little', () => {
    const a = text(112).ayahs.slice(3, 4), k = (n: number, v = 'heard') => Object.fromEntries(Array.from({ length: n }, (_, i) => [`4:${i + 1}`, v]));
    expect(suggest(k(2), a)).toBeNull(); expect(suggest(k(5), a)).toBe('good'); expect(suggest({ ...k(5), '4:2': 'missed' }, a)).toBe('hard'); expect(suggest(k(5, 'missed'), a)).toBe('again');
  });
  it('gives each surah one tile and one colour in every arrangement', () => { const g = layout(true).tiles.map((t) => t.glaze); for (const [w, r] of [[true, true], [false, false], [false, true]] as const) { const t = layout(w, r).tiles; expect(new Set(t.map((x) => x.n)).size).toBe(114); for (const x of t) expect(x.glaze).toBe(g[x.n - 1]); } });
});

describe('coach marks', () => {
  const order = ['1:1', '1:2', '2:1', '2:2', '3:1'];
  it('marks a whole skipped stretch', () => expect(spanMissed({ '1:1': 'heard', '1:2': 'heard', '2:1': 'missed', '3:1': 'heard' }, order)['2:2']).toBe('missed'));
  it('says nothing about words after the child stopped', () => expect(spanMissed({ '1:1': 'heard', '1:2': 'missed' }, order)['2:1']).toBeUndefined());
  it('says nothing about a quiet word with no missed word before it', () => expect(spanMissed({ '1:1': 'heard', '2:1': 'heard', '3:1': 'heard' }, order)['1:2']).toBeUndefined());
});
