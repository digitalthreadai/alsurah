import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Check, X } from 'lucide-react';
import { useApp, useProfile } from '@/store/app';
import { buildPlan, learnedAyahs, trickyAyahs } from '@/lib/plan';
import { isSurah, loadSurah, surahMeta } from '@/lib/quran';
import type { Ayah, Grade } from '@/lib/types';
import { ReciteStep } from './Learn';
import { Burst, GlazeTile } from '@/components/visual';
import { Loading, Problem } from '@/components/ui';

interface Item { surah: number; ayah?: number }
export default function Revise() {
  const p = useProfile()!, [q] = useSearchParams(), nav = useNavigate(), { gradeAyah, reviewSurah } = useApp();
  // The queue is fixed when the session starts, so answers do not reshuffle it under the child.
  const [queue] = useState<Item[]>(() => { const s = Number(q.get('surah')); if (isSurah(s) && p.memorised[s]) return [{ surah: s }]; if (q.get('set') === 'tricky') return trickyAyahs(p); const plan = buildPlan(p); return [...plan.recent, ...plan.older.map((surah) => ({ surah }))]; });
  const [at, setAt] = useState(0), [ayahs, setAyahs] = useState<Ayah[] | null>(null), [failed, setFailed] = useState(false), [good, setGood] = useState(0), item = queue[at];
  useEffect(() => { if (!item) return; let live = true; setAyahs(null); setFailed(false); loadSurah(item.surah).then((t) => live && setAyahs(item.ayah ? [t.ayahs[item.ayah - 1]!] : t.ayahs), () => live && setFailed(true)); return () => { live = false; }; }, [item]);
  if (failed) return <Problem text="This surah did not load. Check your connection." onRetry={() => { setFailed(false); setAt((a) => a); location.reload(); }} />;
  if (!item) return <div className="relative grid justify-items-center gap-6 py-16 text-center"><div className="relative">{queue.length > 0 && <Burst />}<span className="pop grid h-32 w-32 place-items-center rounded-full bg-good text-plaster"><Check size={70} strokeWidth={3} /></span></div><h1 className="text-4xl">{queue.length ? 'Masha’Allah!' : 'Nothing to revise'}</h1>{queue.length > 0 && <p className="text-xl text-soft">{good} of {queue.length} remembered</p>}<Link to="/today" className="btn btn-main !min-h-14 px-8 text-lg">Done</Link></div>;
  const m = surahMeta(item.surah), graded = (g: Grade) => { if (item.ayah) gradeAyah(item.surah, item.ayah, g); else reviewSurah(item.surah, g); if (g === 'good') setGood(good + 1); setAt(at + 1); };
  return (
    <div className="mx-auto grid max-w-2xl gap-6">
      <header className="flex items-center gap-4"><button className="btn-icon -ml-2" aria-label="Stop revising" onClick={() => nav('/today')}><X /></button><div className="flex flex-1 gap-1.5" role="progressbar" aria-label="Revision" aria-valuemin={0} aria-valuemax={queue.length} aria-valuenow={at}>{queue.map((_, i) => <span key={i} className={`h-3 flex-1 rounded-full transition-colors ${i < at ? 'bg-accent' : i === at ? 'bg-accent/40' : 'bg-[var(--bisque)]'}`} />)}</div></header>
      <div className="flex items-center gap-4"><GlazeTile n={item.surah} size={64} to={learnedAyahs(p, item.surah) / m.ayahs} /><div><h1 className="text-2xl">{m.en}</h1><p className="text-lg text-soft">{item.ayah ? `Ayah ${item.ayah}` : 'Whole surah'}</p></div></div>
      {ayahs ? <ReciteStep key={at} surah={item.surah} ayahs={ayahs} onGrade={graded} /> : <Loading />}
    </div>
  );
}
