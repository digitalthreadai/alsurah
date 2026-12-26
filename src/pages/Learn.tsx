import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, Ear, Eye, EyeOff, Mic, Pause, Play, Repeat2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp, useProfile } from '@/store/app';
import { player, usePlayer } from '@/lib/audio';
import { useCoach } from '@/lib/coach';
import { useSurah } from '@/lib/hooks';
import { ayahKey, isSurah, surahMeta } from '@/lib/quran';
import { learnedAyahs } from '@/lib/plan';
import type { Ayah, Grade } from '@/lib/types';
import { AyahText } from '@/components/AyahText';
import { CoachKey, CoachPanel, suggest } from '@/components/CoachPanel';
import { GradeButtons } from '@/components/GradeButtons';
import { SelfRecord } from '@/components/SelfRecord';
import { Burst, Eq, GlazeTile } from '@/components/visual';
import { PlaceIcon } from '@/components/worlds/icons';
import { Loading, Problem } from '@/components/ui';

/** What finishing a whole surah does in the child's chosen place. */
const SHOW = { dome: 'Open its window', lamps: 'Light its lamp', library: 'Bind its book', tiles: 'See my progress' } as const;
const STEPS = [{ id: 'listen', name: 'Listen', icon: Ear }, { id: 'repeat', name: 'Repeat', icon: Repeat2 }, { id: 'hide', name: 'Hide', icon: EyeOff }, { id: 'recite', name: 'Recite', icon: Mic }] as const;
/** Which words are hidden at a level from 0 to 3. Spread through the ayah, and level 3 hides everything. */
export const hiddenAt = (count: number, level: number) => new Set(Array.from({ length: count }, (_, i) => i).filter((i) => level >= 3 || (level === 2 ? i % 3 !== 0 : level === 1 ? i % 3 === 1 || count === 1 : false)));

export function ReciteStep({ surah, ayahs, onGrade }: { surah: number; ayahs: Ayah[]; onGrade: (g: Grade) => void }) {
  const [shown, setShown] = useState(false), { words, phase } = useCoach(), { arabicSize, translation } = useApp((s) => s.settings);
  const heard = phase === 'listening' || phase === 'done', hint = phase === 'done' ? suggest(words, ayahs) : null;
  useEffect(() => { if (phase === 'done') setShown(true); }, [phase]);
  return (
    <div className="grid gap-7">
      <div className="slab min-h-40 px-4 py-6 text-center sm:px-8">{ayahs.map((a) => <AyahText key={a.n} ayah={a} size={arabicSize + 6} hidden={shown ? undefined : new Set(a.w.map((_, i) => i).filter((i) => !(heard && words[`${a.n}:${i + 1}`])))} marks={heard ? words : undefined} />)}
        {shown && ayahs.length === 1 && translation !== 'off' && <p className="mt-3 text-soft">{translation === 'yusufali' ? ayahs[0]!.y : ayahs[0]!.e}</p>}</div>
      {phase === 'done' && <CoachKey />}
      {phase === 'done' && !hint && <p className="text-center text-soft">The coach could not hear enough. You decide how it went.</p>}
      <CoachPanel surah={surah} ayahs={ayahs} onStart={() => setShown(false)} />
      {phase !== 'listening' && (shown ? <GradeButtons onGrade={onGrade} hint={hint} /> : <button className="btn btn-line mx-auto" onClick={() => setShown(true)}><Eye size={20} />Show and check</button>)}
      {phase !== 'listening' && phase !== 'checking' && phase !== 'loading' && <SelfRecord name={`${surahMeta(surah).en} ${ayahs[0]!.n}`} />}
    </div>
  );
}

export default function Learn() {
  const n = Number(useParams().n), ok = isSurah(n);
  return ok ? <Lesson key={n} n={n} /> : <Problem text="That surah does not exist." />;
}
function Lesson({ n }: { n: number }) {
  const meta = surahMeta(n), [q] = useSearchParams(), nav = useNavigate(), profile = useProfile()!, { gradeAyah, finishHomework } = useApp();
  const { translation, translit, arabicSize } = useApp((s) => s.settings), { text, error, retry } = useSurah(n), pl = usePlayer();
  const clamp = (v: string | null, d: number) => Math.min(meta.ayahs, Math.max(1, Number.isInteger(Number(v)) && Number(v) > 0 ? Number(v) : d));
  const from = clamp(q.get('from'), 1), to = Math.max(from, clamp(q.get('to'), Math.min(meta.ayahs, from + 1)));
  // The first time through, an ayah gets all four steps. One the child already knows goes straight to reciting.
  const [known] = useState(() => new Set(Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((a) => (profile.ayahs[ayahKey(n, a)]?.box ?? 0) > 0 || profile.memorised[n])));
  const [start] = useState(() => learnedAyahs(profile, n) / meta.ayahs);
  const [ayah, setAyah] = useState(from), [step, setStep] = useState(known.has(from) ? 3 : 0), [level, setLevel] = useState(1), [peek, setPeek] = useState<Set<number>>(new Set()), [stage, setStage] = useState<'ayah' | 'join' | 'done'>('ayah'), [ready, setReady] = useState(false);
  const cur = text?.ayahs[ayah - 1], join = useMemo(() => text?.ayahs.slice(from - 1, to) ?? [], [text, from, to]);
  useEffect(() => { setReady(false); setPeek(new Set()); setLevel(1); player.stop(); }, [ayah, step, stage]);
  useEffect(() => () => player.stop(), []);
  if (error) return <Problem text="This surah did not load. Check your connection." onRetry={retry} />;
  if (!cur) return <Loading />;
  const total = (to - from + 1) + (to > from ? 1 : 0), doneCount = stage === 'done' ? total : stage === 'join' ? total - 1 : ayah - from;
  const finish = () => { const hw = q.get('hw'); if (hw) finishHomework(hw); setStage('done'); };
  const graded = (g: Grade) => {
    gradeAyah(n, ayah, g);
    if (g === 'again') { setStep(0); return; }
    if (ayah < to) { setAyah(ayah + 1); setStep(known.has(ayah + 1) ? 3 : 0); } else if (to > from) setStage('join'); else finish();
  };
  const busy = pl.status === 'playing' || pl.status === 'loading' || pl.status === 'gap', turn = pl.status === 'gap';
  const plays = 3, listen = () => (pl.request ? player.toggle() : player.play({ surah: n, from: ayah, to: ayah, each: plays, echo: step === 1 ? 1.25 : 0, onDone: () => setReady(true) }));
  const hidden = step === 2 ? new Set([...hiddenAt(cur.w.length, level)].filter((i) => !peek.has(i))) : undefined;
  return (
    <div className="mx-auto grid max-w-2xl gap-6">
      <header className="flex items-center gap-4"><button className="btn-icon -ml-2" aria-label="Leave lesson" onClick={() => nav('/today')}><X /></button><div className="flex flex-1 gap-1.5" role="progressbar" aria-label="Lesson" aria-valuemin={0} aria-valuemax={total} aria-valuenow={doneCount}>{Array.from({ length: total }, (_, i) => <span key={i} className="h-3 flex-1 overflow-hidden rounded-full bg-[var(--bisque)]"><motion.span className="block h-full origin-left rounded-full bg-accent" animate={{ scaleX: i < doneCount ? 1 : i === doneCount && stage === 'ayah' ? (step + 0.35) / 4.4 : 0 }} /></span>)}</div><GlazeTile n={n} size={46} to={learnedAyahs(profile, n) / meta.ayahs} /></header>
      {stage !== 'done' && <div className="flex items-baseline justify-between"><h1 className="text-xl">{meta.en}</h1><span className="font-semibold text-soft">{stage === 'join' ? `Ayahs ${from}–${to}` : `Ayah ${ayah}`}</span></div>}
      {stage === 'ayah' && <ol className="grid grid-cols-4 gap-2">{STEPS.map(({ id, name, icon: Icon }, i) => <li key={id}><button onClick={() => setStep(i)} aria-current={i === step ? 'step' : undefined} className={`grid w-full justify-items-center gap-1 rounded-2xl py-2.5 text-sm font-semibold transition-colors ${i === step ? 'bg-accent text-on-accent' : i < step ? 'bg-accent-wash text-accent' : 'text-soft'}`}>{i < step ? <Check size={22} strokeWidth={3} /> : <Icon size={22} />}{name}</button></li>)}</ol>}
      <AnimatePresence mode="wait" initial={false}><motion.div key={`${stage}-${ayah}-${step}`} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.2 }}>
        {stage === 'ayah' && step < 3 && <div className="grid gap-7">
          <div className="slab px-4 py-7 text-center sm:px-8"><AyahText ayah={cur} size={arabicSize + 8} now={pl.ayah === ayah ? pl.word : null} hidden={hidden} onWord={step === 2 ? (i) => setPeek((s) => new Set(s).add(i)) : undefined} />
            {translit && cur.t && step < 2 && <p className="mt-3 text-lg text-accent">{cur.t}</p>}{translation !== 'off' && <p className="mt-2 text-soft">{translation === 'yusufali' ? cur.y : cur.e}</p>}</div>
          {step < 2 ? <div className="grid justify-items-center gap-4">
            <div className="flex items-center gap-6">
              <button onClick={listen} aria-label={busy ? 'Pause' : 'Play'} className={`relative z-0 grid h-24 w-24 place-items-center rounded-full bg-accent text-on-accent shadow-lg transition-opacity ${turn ? 'opacity-40' : ''}`}>{busy && !turn ? <Pause size={38} fill="currentColor" /> : <Play size={40} fill="currentColor" className="ml-1" />}</button>
              {step === 1 && <motion.span animate={{ scale: turn ? 1.12 : 0.9, opacity: turn ? 1 : 0.35 }} className={`relative z-0 grid h-24 w-24 place-items-center rounded-full bg-[var(--g-saffron)] text-[#2b3440] ${turn ? 'pulse-ring' : ''}`}><Mic size={40} aria-hidden /></motion.span>}
            </div>
            <p role="status" className="flex min-h-7 items-center gap-2 text-lg font-semibold">{turn ? 'Your turn' : pl.status === 'loading' ? 'Loading…' : pl.status === 'playing' ? <><Eq on />{step ? 'Listen' : ''}</> : ''}</p>
            <div className="flex gap-2" role="img" aria-label={`Play ${ready ? plays : pl.take} of ${plays}`}>{Array.from({ length: plays }, (_, i) => <span key={i} className={`h-3 w-3 rounded-full transition-colors ${ready || (pl.request && i < pl.take) ? 'bg-accent' : 'bg-[var(--bisque-line)]'}`} />)}</div>
            {pl.error && <p role="alert" className="max-w-sm rounded-xl bg-warn-wash px-4 py-3 text-center text-sm text-warn">{pl.error}</p>}
          </div> : <div className="mx-auto grid w-full max-w-sm gap-3"><div role="radiogroup" aria-label="Words hidden" className="grid grid-cols-3 gap-2">{[1, 2, 3].map((l) => <button key={l} role="radio" aria-checked={level === l} aria-label={['A few hidden', 'Most hidden', 'All hidden'][l - 1]} onClick={() => { setLevel(l); setPeek(new Set()); }} className={`flex h-14 items-center justify-center gap-1.5 rounded-2xl border-2 ${level === l ? 'border-accent bg-accent-wash' : 'border-line bg-slab'}`}>{[0, 1, 2].map((i) => <span key={i} className={`h-3.5 w-5 rounded ${i < l ? 'bg-[var(--bisque-line)]' : 'bg-accent'}`} />)}</button>)}</div><p className="text-center text-soft">Tap a gap to peek</p></div>}
          <button className={`btn ${ready || step === 2 ? 'btn-main' : 'btn-soft'} !min-h-14 text-lg`} onClick={() => (step === 2 && level < 3 ? (setLevel(level + 1), setPeek(new Set())) : setStep(step + 1))}>{step === 2 && level < 3 ? <><EyeOff size={20} />Hide more</> : <>Next<ArrowRight size={20} /></>}</button>
        </div>}
        {stage === 'ayah' && step === 3 && <ReciteStep key={ayah} surah={n} ayahs={[cur]} onGrade={graded} />}
        {stage === 'join' && <ReciteStep key="join" surah={n} ayahs={join} onGrade={(g) => { if (g === 'again') { setAyah(from); setStep(2); setStage('ayah'); } else finish(); }} />}
        {stage === 'done' && <div className="relative grid justify-items-center gap-6 py-10 text-center"><div className="relative"><Burst /><motion.div initial={{ scale: 0.6, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 160, damping: 12 }}><GlazeTile n={n} size={190} from={start} to={learnedAyahs(profile, n) / meta.ayahs} /></motion.div></div><h1 className="text-4xl">{profile.memorised[n] && start < 1 ? 'A whole surah, masha’Allah!' : 'Masha’Allah!'}</h1><p className="text-xl text-soft">{meta.en}, {learnedAyahs(profile, n)} of {meta.ayahs}</p><div className="flex flex-wrap justify-center gap-3">{profile.memorised[n] && start < 1 && <Link to={`/wall?new=${n}`} className="btn btn-main !min-h-14 px-7 text-lg"><PlaceIcon size={24} />{SHOW[profile.world ?? 'tiles']}</Link>}<Link to="/today" className={`btn ${profile.memorised[n] && start < 1 ? 'btn-line' : 'btn-main'} !min-h-14 px-8 text-lg`}>Done<Check size={22} strokeWidth={3} /></Link>{profile.memorised[n] && <Link to={`/certificate/${n}`} className="btn btn-line !min-h-14 px-6">Certificate</Link>}</div></div>}
      </motion.div></AnimatePresence>
    </div>
  );
}
