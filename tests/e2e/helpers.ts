import type { Page } from '@playwright/test';
/** A short, quiet tone to stand in for recitation, so tests do not depend on outside servers. */
export function tone(seconds = 0.5) {
  const rate = 8000, n = Math.floor(rate * seconds), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin(i / 3) * 900), 44 + i * 2);
  return b;
}
const HOSTS = /https:\/\/(verses\.quran\.com|everyayah\.com)\//;
/** Answers recitation requests. `down` lists hosts that fail. Returns the files asked for, in order, without preloads repeated. */
export async function serveAudio(page: Page, o: { down?: string[]; seconds?: number } = {}) {
  const state = { asked: [] as string[], down: o.down ?? [] };
  await page.route(HOSTS, (r) => { const u = new URL(r.request().url()); state.asked.push(`${u.host}${u.pathname}`); return state.down.includes(u.host) ? r.fulfill({ status: 404 }) : r.fulfill({ body: tone(o.seconds), contentType: 'audio/wav' }); });
  return state;
}
export async function child(page: Page, extra: object = {}) {
  const now = new Date(), d = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const profile = { id: 'p1', name: 'Maryam', glaze: 'cobalt', created: d, pace: 2, route: 'end', ayahs: {}, memorised: { 1: { box: 4, due: '2099-01-01', right: 1, wrong: 0, last: d, at: d, by: 'adult' } }, homework: [], log: {}, ...extra };
  const state = { state: { profiles: [profile], active: 'p1', settings: { reciter: 'alafasy', speed: 1, translation: 'sahih', translit: true, arabicSize: 34, theme: 'light' }, classes: [] }, version: 1 };
  await page.addInitScript((s) => { if (!localStorage.getItem('alsurah.v2')) localStorage.setItem('alsurah.v2', s); }, JSON.stringify(state));
}
export const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('alsurah.v2')!).state);
