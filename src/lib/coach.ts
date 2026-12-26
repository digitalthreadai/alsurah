import { create } from 'zustand';
import type { Microphone, Tilawa } from '@tilawa/core/web';

/**
 * The recitation coach. A speech model runs in the browser and follows the child word by word.
 * It listens only: audio never leaves the device, usage reporting is off, and it never produces Quran text.
 */
export type WordState = 'heard' | 'missed' | 'changed';
interface CoachState {
  phase: 'off' | 'loading' | 'ready' | 'listening' | 'checking' | 'done' | 'error';
  progress: number; level: number; error: string | null;
  /** Keyed "ayah:word", both counted from 1. */
  words: Record<string, WordState>;
  at: string | null; extra: number;
}
const clean = { words: {}, at: null, extra: 0, level: 0, error: null };
export const useCoach = create<CoachState>(() => ({ phase: 'off', progress: 0, ...clean }));
const set = useCoach.setState;

const ASSETS = import.meta.env.VITE_TILAWA_ASSETS as string | undefined;
let engine: Promise<Tilawa> | null = null;
let mic: Microphone | null = null;
let stopSession: (() => Promise<void>) | null = null;

export function loadCoach(): Promise<Tilawa> {
  if (engine) return engine;
  set({ phase: 'loading', progress: 0, error: null });
  const seen: Record<string, number> = {};
  engine = import('@tilawa/core/web').then(({ createTilawa }) => createTilawa({
    telemetry: false,
    ...(ASSETS ? { assetBase: ASSETS } : {}),
    wasmPaths: new URL(`${import.meta.env.BASE_URL}ort/`, location.href).href,
    onProgress: (p) => { seen[p.stage] = p.fraction; set({ progress: Math.min(1, (seen.model ?? 0) * 0.95 + (seen.reference ?? 0) * 0.05) }); },
  }));
  engine.then(() => set({ phase: 'ready', progress: 1 }), () => {
    engine = null;
    set({ phase: 'error', error: navigator.onLine ? 'The coach could not be downloaded. Check the connection and try again.' : 'The coach needs the internet the first time. After that it works offline.' });
  });
  return engine;
}

/**
 * When a stretch is skipped, the model reports only its first word. Carry that mark across the silent words after it,
 * up to the next one that was heard. Words with no missed word before them stay unmarked, since the model may just be unsure.
 */
export function spanMissed(words: Record<string, WordState>, order: string[]): Record<string, WordState> {
  const out = { ...words }, heardLater = (i: number) => order.slice(i + 1).some((k) => words[k] === 'heard');
  order.forEach((k, i) => { if (!out[k] && i > 0 && out[order[i - 1]!] === 'missed' && heardLater(i)) out[k] = 'missed'; });
  return out;
}

const micMessage = (e: unknown) => {
  const reason = (e as { reason?: string }).reason ?? (e as Error).name;
  if (reason === 'denied' || reason === 'NotAllowedError') return 'The microphone is blocked. Ask a grown-up to allow it in the browser settings, then try again.';
  return 'No microphone was found. You can still practice by reciting to someone.';
};

export async function startCoach(surah: number, from: number, counts: number[]): Promise<boolean> {
  const to = from + counts.length - 1, lastAyahWords = counts.at(-1)!, order = counts.flatMap((c, i) => Array.from({ length: c }, (_, w) => `${from + i}:${w + 1}`));
  await stopCoach();
  let tilawa: Tilawa;
  try { tilawa = await loadCoach(); } catch { return false; }
  set({ ...clean, phase: 'ready' });
  const session = tilawa.startMemorization({ surah, fromAyah: from, toAyah: to });
  // Word positions must line up with the words on screen. If they ever do not, say nothing rather than mark the wrong word.
  const end = session.passage?.to;
  if (end && end.word !== lastAyahWords) { set({ phase: 'error', error: 'The coach cannot follow this ayah yet. Please recite it to someone.' }); return false; }
  const inside = (w: { surah: number; ayah: number }) => w.surah === surah && w.ayah >= from && w.ayah <= to;
  session.subscribe((e) => {
    if (e.type === 'position' && e.state === 'locked' && e.observed[0]) {
      const { word, span } = e.observed[0];
      if (!inside(word)) return;
      set((s) => {
        const words = { ...s.words };
        if (inside(span.start) && span.start.ayah === word.ayah) for (let w = span.start.word; w <= word.word; w++) words[`${word.ayah}:${w}`] ??= 'heard';
        words[`${word.ayah}:${word.word}`] ??= 'heard';
        return { words, at: `${word.ayah}:${word.word}` };
      });
    }
    if (e.type === 'checker' && inside(e.location)) {
      const key = `${e.location.ayah}:${e.location.word}`;
      if (e.state === 'confirmed') set((s) => (e.errorClass === 'added_word' ? { extra: s.extra + 1 } : { words: { ...s.words, [key]: e.errorClass === 'wrong_word' ? 'changed' : 'missed' } }));
      // The child went back and fixed it: that is good reciting, so clear the mark.
      if (e.state === 'resolved') set((s) => ({ words: { ...s.words, [key]: 'heard' } }));
    }
  });
  try {
    mic = await tilawa.listen(session, { onLevel: (db) => set({ level: Math.max(0, Math.min(1, (db + 60) / 50)) }) });
  } catch (e) { set({ phase: 'error', error: micMessage(e) }); return false; }
  set({ phase: 'listening' });
  stopSession = async () => { set({ phase: 'checking', level: 0 }); await mic?.stop(); mic = null; set((s) => ({ phase: 'done', at: null, words: spanMissed(s.words, order) })); };
  return true;
}
export async function stopCoach() { const s = stopSession; stopSession = null; if (s) await s().catch(() => set({ phase: 'done' })); }
export async function resetCoach() { await stopCoach(); set({ ...clean, phase: engine ? 'ready' : 'off' }); }
