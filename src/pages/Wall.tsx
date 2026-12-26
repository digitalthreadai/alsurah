import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { BookOpen, ChevronLeft, ChevronRight, Flame, Images, RefreshCw, Share2, X } from 'lucide-react';
import { snapshot, useApp, useProfile } from '@/store/app';
import { useMedia } from '@/lib/hooks';
import { surahMeta } from '@/lib/quran';
import { ayahsMemorised, learnedAyahs, streak, surahStatus } from '@/lib/plan';
import { progressLink } from '@/lib/share';
import type { Profile } from '@/lib/types';
import { Mosaic } from '@/components/Mosaic';
import { GlazeTile } from '@/components/visual';
import { Dialog } from '@/components/ui';
import { ShareCard } from '@/components/ShareCard';
import { PlaceIcon } from '@/components/worlds/icons';
import { WorldPicker } from '@/components/worlds/WorldPicker';
import { canShowWorlds, WorldView } from '@/components/worlds/WorldView';
import { worldOf } from '@/components/worlds/data';

const SEEN = 'alsurah.seen', readSeen = (id: string): number[] | null => { try { const v = JSON.parse(localStorage.getItem(SEEN) ?? '{}')[id]; return Array.isArray(v) ? v : null; } catch { return null; } };
/** Children who begin with the short surahs meet Al-Fatihah first, then An-Nas and upward. */
const PATH = [1, ...Array.from({ length: 113 }, (_, i) => 114 - i)];
const step = (n: number | null, d: number) => PATH[(PATH.indexOf(n ?? 1) + d + 114) % 114]!;

export default function Wall() {
  const p = useProfile()!, edit = useApp((s) => s.editProfile), wide = useMedia('(min-width: 900px)');
  const [able, setAble] = useState(canShowWorlds), [pick, setPick] = useState<number | null>(null), [share, setShare] = useState(false), [choosing, setChoosing] = useState(false);
  const known = useMemo(() => Object.keys(p.memorised).map(Number), [p]);
  // Surahs finished since the last visit get their own moment when the page opens.
  const [query] = useSearchParams(), just = Number(query.get('new')), [before] = useState(() => readSeen(p.id)), fresh = useMemo(() => known.filter((n) => n === just || (before && !before.includes(n))).slice(-3), [before, known, just]);
  useEffect(() => { try { localStorage.setItem(SEEN, JSON.stringify({ ...JSON.parse(localStorage.getItem(SEEN) ?? '{}'), [p.id]: known })); } catch { /* the page still works without it */ } }, [known, p.id]);
  const lights = useMemo(() => Array.from({ length: 115 }, (_, n) => (n ? { fill: learnedAyahs(p, n) / surahMeta(n).ayahs, faded: surahStatus(p, n) === 'fading', isNew: fresh.includes(n) } : { fill: 0, faded: false, isNew: false })), [p, fresh]);
  const fail = useCallback(() => setAble(false), []), choose = (world: Profile['world']) => { edit(p.id, { world }); setPick(null); setChoosing(false); };
  const tiles = !able || p.world === 'tiles', world = worldOf(p.world), way = world.onward === 'right' ? 1 : -1, fading = lights.filter((x) => x.faded).length, s = pick ? surahMeta(pick) : null;
  useEffect(() => { if (tiles || !p.world) return; const key = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest('input,textarea,dialog')) return; if (e.key === 'ArrowLeft') setPick((n) => step(n, -way)); else if (e.key === 'ArrowRight') setPick((n) => step(n, way)); else if (e.key === 'Escape') setPick(null); }; addEventListener('keydown', key); return () => removeEventListener('keydown', key); }, [tiles, p.world, way]);
  const stats = [{ icon: PlaceIcon, v: known.length, l: 'surahs' }, { icon: BookOpen, v: ayahsMemorised(p), l: 'ayahs' }, fading ? { icon: RefreshCw, v: fading, l: 'to review' } : { icon: Flame, v: streak(p), l: 'days' }];
  const dialogs = <>
    <Dialog open={share} onClose={() => setShare(false)} title="Show my teacher">{share && <ShareCard link={progressLink(snapshot(p))} title={`${p.name}’s progress`} text={`${p.name}’s Quran progress`} />}</Dialog>
    <Dialog open={choosing} onClose={() => setChoosing(false)} title="Choose a place">{choosing && <WorldPicker value={p.world} onPick={choose} onTiles={() => choose('tiles')} />}</Dialog>
  </>;
  const card = s && <div className="flex items-center gap-4"><GlazeTile n={s.n} size={72} to={lights[s.n]!.fill} from={lights[s.n]!.fill} /><div className="min-w-0 flex-1"><p className="flex items-baseline justify-between gap-3"><b className="truncate text-2xl font-semibold">{s.en}</b><span className="arabic-name shrink-0 text-2xl">{s.ar}</span></p><p className="truncate text-soft">{s.meaning}</p><div className="mt-2 flex items-center gap-3"><span className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--bisque-line)]"><motion.span className="block h-full rounded-full bg-accent" initial={{ width: 0 }} animate={{ width: `${lights[s.n]!.fill * 100}%` }} transition={{ duration: 0.7 }} /></span><span className="text-sm font-semibold tabular-nums">{learnedAyahs(p, s.n)}/{s.ayahs}</span></div></div></div>;

  if (able && !p.world) return <div className="grid gap-6"><h1 className="text-3xl sm:text-4xl">Choose your place</h1><WorldPicker big onPick={choose} onTiles={() => choose('tiles')} /></div>;
  if (tiles) return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between gap-2"><h1 className="text-3xl sm:text-4xl">Progress</h1><div className="flex gap-2">{able && <button className="btn-icon bg-accent-wash text-accent" aria-label="Change the place" onClick={() => setChoosing(true)}><Images size={22} /></button>}<button className="btn btn-soft" onClick={() => setShare(true)}><Share2 size={20} />Share</button></div></div>
      <ul className="grid grid-cols-3 gap-3">{stats.map(({ icon: Icon, v, l }) => <li key={l} className="slab flex flex-col items-center gap-1 p-4 sm:flex-row sm:gap-4 sm:px-6"><Icon className="text-accent" size={26} /><span className="text-center sm:text-left"><b className="block text-3xl font-semibold leading-none tabular-nums">{v}</b><span className="text-soft">{l}</span></span></li>)}</ul>
      <Mosaic wide={wide} fromEnd={p.route !== 'start'} names animate state={(n) => lights[n]!} onPick={setPick} label="Your 114 surahs" />
      <Dialog open={!!s} onClose={() => setPick(null)} title="">{s && <div className="grid gap-5">{card}<Link to={`/surah/${s.n}`} className="btn btn-main !min-h-14 text-lg">Open</Link></div>}</Dialog>
      {dialogs}
    </div>
  );
  const chip = 'grid h-12 w-12 place-items-center rounded-full border border-white/15 bg-[#1d1a18]/65 text-white backdrop-blur-md transition-transform active:scale-90';
  return (
    <div className="world-stage relative overflow-hidden text-white">
      <WorldView world={world} lights={lights} focus={pick} onPick={setPick} onFail={fail} label={`${p.name} has memorized ${known.length} of 114 surahs. Each one is a ${world.piece}. Use the arrow buttons to visit them one by one, or choose Simple tiles for a list.`} />
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 bg-gradient-to-b from-[#14110f]/70 to-transparent p-4 pb-14 sm:p-6 sm:pb-16">
        <div><h1 className="sr-only">Progress</h1><ul className="flex flex-wrap gap-1.5 sm:gap-2">{stats.map(({ icon: Icon, v, l }) => <li key={l} title={l} className="flex items-center gap-1.5 rounded-full border border-white/15 bg-[#1d1a18]/65 px-3 py-2 backdrop-blur-md sm:px-3.5"><Icon size={17} className="text-[#e2c08a]" /><b className="font-semibold leading-none tabular-nums sm:text-lg">{v}</b><span className="sr-only">{l}</span></li>)}</ul></div>
        <div className="pointer-events-auto flex shrink-0 gap-2"><button className={chip} aria-label="Change the place" onClick={() => { setPick(null); setChoosing(true); }}><Images size={20} /></button><button className={chip} aria-label="Show my teacher" onClick={() => setShare(true)}><Share2 size={20} /></button></div>
      </div>
      <AnimatePresence>{s ? (
        <motion.section key="card" aria-label={s.en} initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 32 }} className="absolute inset-x-3 bottom-3 mx-auto max-w-md rounded-3xl bg-slab p-4 text-ink shadow-2xl sm:bottom-6 md:p-5">
          {card}<div className="mt-4 flex gap-2"><button className="btn-icon bg-accent-wash text-accent" aria-label={way > 0 ? 'Previous surah along' : 'Next surah along'} onClick={() => setPick(step(pick, -way))}><ChevronLeft /></button><Link to={`/surah/${s.n}`} className="btn btn-main flex-1">Open</Link><button className="btn-icon bg-accent-wash text-accent" aria-label={way > 0 ? 'Next surah along' : 'Previous surah along'} onClick={() => setPick(step(pick, way))}><ChevronRight /></button><button className="btn-icon" aria-label="Back to the whole view" onClick={() => setPick(null)}><X /></button></div>
        </motion.section>
      ) : <motion.div key="tools" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute bottom-4 right-4 sm:bottom-6 sm:right-6"><button className={chip} aria-label="Visit each surah" onClick={() => setPick(1)}>{way > 0 ? <ChevronRight size={22} /> : <ChevronLeft size={22} />}</button></motion.div>}</AnimatePresence>
      {dialogs}
    </div>
  );
}
