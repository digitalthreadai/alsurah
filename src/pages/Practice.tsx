import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowDownUp, Check, Puzzle, StepForward, Volume2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp, useProfile } from '@/store/app';
import { gameSurahs, gapQuestions, nextQuestions, orderRound } from '@/lib/games';
import { isSurah, loadSurah, surahMeta } from '@/lib/quran';
import { player, usePlayer } from '@/lib/audio';
import type { Ayah, SurahText } from '@/lib/types';
import { AyahText } from '@/components/AyahText';
import { Burst, Eq, GlazeTile } from '@/components/visual';
import { Loading, Problem } from '@/components/ui';

const GAMES = [{ id: 'next', name: 'What’s next?', icon: StepForward, glaze: 'cobalt' }, { id: 'gap', name: 'Missing word', icon: Puzzle, glaze: 'pomegranate' }, { id: 'order', name: 'In order', icon: ArrowDownUp, glaze: 'leaf' }] as const;
export default function Practice() {
  const p = useProfile()!, surahs = useMemo(() => gameSurahs(p).slice(0, 24), [p]), [pick, setPick] = useState(surahs[0]!);
  return (
    <div className="grid gap-8">
      <h1 className="text-3xl sm:text-4xl">Practice</h1>
      <div role="radiogroup" aria-label="Surah" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">{surahs.map((n) => <button key={n} role="radio" aria-checked={pick === n} onClick={() => setPick(n)} className={`grid w-28 shrink-0 justify-items-center gap-2 rounded-3xl border-2 bg-slab p-3 ${pick === n ? 'border-accent' : 'border-line'}`}><GlazeTile n={n} size={62} to={1} from={1} /><span className="w-full truncate text-center text-sm font-semibold">{surahMeta(n).en}</span></button>)}</div>
      <ul className="grid gap-4 sm:grid-cols-3">{GAMES.map(({ id, name, icon: Icon, glaze }, i) => <motion.li key={id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}><Link to={`/practice/${id}/${pick}`} className="group flex items-center gap-5 rounded-[1.8rem] p-6 text-xl font-semibold text-white sm:grid sm:min-h-56 sm:content-between" style={{ background: `color-mix(in oklab, var(--g-${glaze}) 88%, #241c12)` }}><Icon size={52} strokeWidth={1.75} className="transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-6" />{name}</Link></motion.li>)}</ul>
    </div>
  );
}
/** Keyed by game and surah, so a new game never starts with the last one's score. */
export function Game() { const { game = '', n = '' } = useParams(); return <GameRound key={`${game}/${n}`} game={game} surah={Number(n)} />; }
function GameRound({ game, surah }: { game: string; surah: number }) {
  const nav = useNavigate(), log = useApp((s) => s.logPractice), [text, setText] = useState<SurahText | null>(null), [bad, setBad] = useState(false), [score, setScore] = useState<{ right: number; total: number } | null>(null), [round, setRound] = useState(0);
  useEffect(() => { let live = true; loadSurah(surah).then((t) => live && setText(t), () => live && setBad(true)); return () => { live = false; }; }, [surah]);
  const meta = GAMES.find((g) => g.id === game);
  if (!meta || bad || !isSurah(surah)) return <Problem text="This game could not start." onRetry={() => nav('/practice')} />;
  const end = (right: number, total: number) => { log(right, total); setScore({ right, total }); };
  return (
    <div className="mx-auto grid max-w-2xl gap-6">
      <header className="flex items-center gap-3"><button className="btn-icon -ml-2" aria-label="Leave game" onClick={() => nav('/practice')}><X /></button><h1 className="flex-1 text-xl">{meta.name}</h1><span className="font-semibold text-soft">{surahMeta(surah).en}</span></header>
      {!text ? <Loading /> : score ? <div className="relative grid justify-items-center gap-6 py-10 text-center"><div className="relative">{score.right === score.total && <Burst />}<div className="pop flex gap-1.5">{Array.from({ length: score.total }, (_, i) => <span key={i} className={`grid h-12 w-12 place-items-center rounded-2xl ${i < score.right ? 'bg-good text-plaster' : 'bg-[var(--bisque)]'}`}>{i < score.right && <Check strokeWidth={3} />}</span>)}</div></div><h2 className="text-4xl">{score.right === score.total ? 'Masha’Allah!' : 'Good try!'}</h2><p className="text-xl text-soft">{score.right} of {score.total}</p><div className="flex gap-3"><button className="btn btn-main !min-h-14 px-7" onClick={() => { setScore(null); setRound(round + 1); }}>Play again</button><Link to="/practice" className="btn btn-line !min-h-14">Done</Link></div></div>
        : meta.id === 'order' ? <Order key={round} t={text} end={end} /> : <Quiz key={round} t={text} kind={meta.id} end={end} />}
    </div>
  );
}
const Dots = ({ at, total }: { at: number; total: number }) => <div className="flex gap-1.5" role="img" aria-label={`Question ${at + 1} of ${total}`}>{Array.from({ length: total }, (_, i) => <span key={i} className={`h-2.5 flex-1 rounded-full ${i < at ? 'bg-accent' : i === at ? 'bg-accent/40' : 'bg-[var(--bisque)]'}`} />)}</div>;
function Hear({ s, a }: { s: number; a: number }) { const { status, ayah } = usePlayer(), on = ayah === a && (status === 'playing' || status === 'loading'); useEffect(() => () => player.stop(), []); return <button className="btn-icon bg-accent-wash text-accent" aria-label={`Hear ayah ${a}`} onClick={() => (on ? player.stop() : player.play({ surah: s, from: a, to: a }))}>{on ? <Eq on /> : <Volume2 />}</button>; }

function Quiz({ t, kind, end }: { t: SurahText; kind: 'next' | 'gap'; end: (r: number, n: number) => void }) {
  const [qs] = useState(() => (kind === 'next' ? nextQuestions(t).map((q) => ({ ayah: q.prompt, index: null as number | null, options: q.options.map((o) => ({ key: String(o.n), right: o === q.answer, ayah: o as Ayah | null, word: '' })) })) : gapQuestions(t).map((q) => ({ ayah: q.ayah, index: q.index as number | null, options: q.options.map((o, i) => ({ key: String(i), right: o.right, ayah: null as Ayah | null, word: o.word })) }))));
  const [at, setAt] = useState(0), [right, setRight] = useState(0), [picked, setPicked] = useState<string | null>(null), q = qs[at];
  if (!q) return <Problem text="This surah is too short for this game. Pick another one." />;
  const chosen = q.options.find((o) => o.key === picked);
  const go = () => { player.stop(); if (at + 1 < qs.length) { setAt(at + 1); setPicked(null); } else end(right, qs.length); };
  return (
    <div className="grid gap-6"><Dots at={at} total={qs.length} />
      <div className="slab px-4 py-6 text-center"><AyahText ayah={q.ayah} size={34} hidden={q.index !== null && !picked ? new Set([q.index]) : undefined} now={picked ? q.index : null} />{(kind === 'next' || picked) && <Hear s={t.n} a={q.ayah.n} />}</div>
      <div className={kind === 'gap' ? 'grid grid-cols-2 gap-3' : 'grid gap-3'}>{q.options.map((o) => { const state = !picked ? '' : o.right ? '!border-good !bg-good-wash' : o.key === picked ? 'shake !border-bad !bg-bad-wash' : 'opacity-50'; return <button key={o.key} disabled={!!picked} onClick={() => { setPicked(o.key); if (o.right) setRight(right + 1); }} className={`relative rounded-3xl border-2 border-line bg-slab px-4 py-2 text-center transition-colors ${state}`}>{o.ayah ? <span className="quran" lang="ar" style={{ '--quran-size': '28px' } as React.CSSProperties}>{o.ayah.w.join(' ')}</span> : <span className="quran" lang="ar">{o.word}</span>}{picked && o.right && <Check className="absolute right-3 top-3 text-good" strokeWidth={3} aria-label="Right answer" />}</button>; })}</div>
      <p role="status" className="sr-only">{chosen ? (chosen.right ? 'Right' : 'Not this one') : ''}</p>
      <AnimatePresence>{picked && <motion.button initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="btn btn-main !min-h-14 text-lg" onClick={go} autoFocus>Next</motion.button>}</AnimatePresence>
    </div>
  );
}
function Order({ t, end }: { t: SurahText; end: (r: number, n: number) => void }) {
  const [r] = useState(() => orderRound(t)), [placed, setPlaced] = useState(0), [slip, setSlip] = useState<number | null>(null), [slips, setSlips] = useState(0);
  // Only the correct next ayah is ever placed, so the Quran is never shown assembled in the wrong order.
  const tap = (a: Ayah) => { if (a.n === r.from + placed) { setSlip(null); if (placed + 1 === r.ayahs.length) { setPlaced(placed + 1); setTimeout(() => end(Math.max(0, r.ayahs.length - slips), r.ayahs.length), 700); } else setPlaced(placed + 1); } else { setSlip(a.n); setSlips(slips + 1); setTimeout(() => setSlip(null), 450); } };
  return (
    <div className="grid gap-5"><ol className="slab grid min-h-24 gap-1 px-4 py-3" aria-label="In order">{r.ayahs.slice(0, placed).map((a) => <motion.li key={a.n} layoutId={`o${a.n}`} className="text-center"><AyahText ayah={a} size={27} /></motion.li>)}{placed < r.ayahs.length && <li className="mx-auto my-3 h-12 w-3/4 rounded-2xl border-2 border-dashed border-[var(--bisque-line)]" aria-hidden />}</ol>
      <div className="grid gap-3">{r.mixed.filter((a) => a.n >= r.from + placed).map((a) => <motion.button key={a.n} layoutId={`o${a.n}`} onClick={() => tap(a)} className={`rounded-3xl border-2 bg-slab px-4 py-1 ${slip === a.n ? 'shake border-bad' : 'border-line'}`}><span className="quran" lang="ar" style={{ '--quran-size': '27px' } as React.CSSProperties}>{a.w.join(' ')}</span></motion.button>)}</div></div>
  );
}
