import { useEffect } from 'react';
import { Download, Mic, RotateCcw, Square } from 'lucide-react';
import { motion } from 'motion/react';
import { loadCoach, resetCoach, startCoach, stopCoach, useCoach } from '@/lib/coach';
import { player } from '@/lib/audio';
import type { Ayah, Grade } from '@/lib/types';

/** What the coach heard, as a gentle suggestion. Null when it did not hear enough to say anything useful. */
export function suggest(words: Record<string, string>, ayahs: Ayah[]): Grade | null {
  const all = ayahs.flatMap((a) => a.w.map((_, i) => `${a.n}:${i + 1}`));
  const marks = all.map((k) => words[k]).filter(Boolean), slips = marks.filter((m) => m !== 'heard').length;
  if (marks.length < all.length * 0.6) return null;
  return slips === 0 ? 'good' : slips <= Math.max(1, Math.round(all.length * 0.12)) ? 'hard' : 'again';
}

export function CoachPanel({ surah, ayahs, onStart, onDone }: { surah: number; ayahs: Ayah[]; onStart?: () => void; onDone?: () => void }) {
  const { phase, progress, level, error } = useCoach();
  const from = ayahs[0]!.n, last = ayahs.at(-1)!;
  useEffect(() => () => { void resetCoach(); }, [surah, from, last.n]);
  const start = async () => { player.stop(); if (await startCoach(surah, from, ayahs.map((a) => a.w.length))) onStart?.(); };
  const stop = async () => { await stopCoach(); onDone?.(); };
  if (phase === 'loading') return <div className="grid justify-items-center gap-3" role="status"><div className="h-3 w-56 overflow-hidden rounded-full bg-[var(--bisque)]"><div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${progress * 100}%` }} /></div><p className="text-sm text-soft">Getting the coach ready, {Math.round(progress * 100)}%</p></div>;
  const listening = phase === 'listening';
  return (
    <div className="grid justify-items-center gap-3">
      <button className={`relative z-0 grid h-24 w-24 place-items-center rounded-full bg-accent text-on-accent shadow-lg ${listening ? 'pulse-ring' : ''}`} disabled={phase === 'checking'} onClick={() => void (listening ? stop() : start())} aria-label={listening ? 'I have finished' : phase === 'done' ? 'Recite again' : 'Recite to the coach'}>
        {listening && <motion.span aria-hidden className="absolute inset-0 rounded-full border-4 border-[var(--g-saffron)]" animate={{ scale: 1 + level * 0.35 }} transition={{ duration: 0.1 }} />}
        {listening ? <Square size={32} fill="currentColor" /> : phase === 'done' ? <RotateCcw size={34} /> : <Mic size={38} />}
      </button>
      <p className="min-h-6 text-center font-semibold" role="status">{phase === 'checking' ? 'Checking…' : listening ? 'Listening…' : phase === 'done' ? 'Recite again' : 'Recite to the coach'}</p>
      {phase === 'off' && <p className="flex items-center gap-1.5 text-sm text-soft"><Download size={15} />55 MB, first time only</p>}
      {error && <p role="alert" className="max-w-sm rounded-xl bg-warn-wash px-4 py-3 text-center text-sm text-warn">{error}</p>}
      {error && phase === 'error' && <button className="btn btn-soft" onClick={() => void loadCoach().catch(() => {})}>Try again</button>}
    </div>
  );
}
export const CoachKey = () => <p className="flex justify-center gap-5 text-sm font-semibold"><span className="flex items-center gap-1.5 text-good"><i className="h-3 w-3 rounded-full bg-good" />Heard</span><span className="flex items-center gap-1.5 text-warn"><i className="h-3 w-3 rounded-full bg-warn" />Missed</span><span className="flex items-center gap-1.5 text-bad"><i className="h-3 w-3 rounded-full bg-bad" />Different</span></p>;
