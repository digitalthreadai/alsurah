import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Check, Flame, RefreshCw, Share2 } from 'lucide-react';
import { snapshot, useProfile } from '@/store/app';
import { useMedia } from '@/lib/hooks';
import { surahMeta } from '@/lib/quran';
import { ayahsMemorised, learnedAyahs, streak, surahStatus } from '@/lib/plan';
import { progressLink } from '@/lib/share';
import { Mosaic } from '@/components/Mosaic';
import { GlazeTile } from '@/components/visual';
import { Dialog } from '@/components/ui';
import { ShareCard } from '@/components/ShareCard';

export default function Wall() {
  const p = useProfile()!, wide = useMedia('(min-width: 900px)'), [pick, setPick] = useState<number | null>(null), [share, setShare] = useState(false);
  const states = useMemo(() => Array.from({ length: 115 }, (_, n) => (n ? { fill: learnedAyahs(p, n) / surahMeta(n).ayahs, faded: surahStatus(p, n) === 'fading' } : { fill: 0 })), [p]);
  const lit = Object.keys(p.memorised).length, s = pick ? surahMeta(pick) : null, fading = states.filter((x) => x.faded).length;
  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between"><h1 className="text-3xl sm:text-4xl">My wall</h1><button className="btn btn-soft" onClick={() => setShare(true)}><Share2 size={20} />Show my teacher</button></div>
      <ul className="grid grid-cols-3 gap-3">{[{ icon: Check, v: lit, l: 'surahs' }, { icon: BookOpen, v: ayahsMemorised(p), l: 'ayahs' }, { icon: fading ? RefreshCw : Flame, v: fading || streak(p), l: fading ? 'to revise' : 'days' }].map(({ icon: Icon, v, l }) => <li key={l} className="slab flex flex-col items-center gap-1 p-4 sm:flex-row sm:gap-4 sm:px-6"><Icon className="text-accent" size={26} /><span className="text-center sm:text-left"><b className="block text-3xl font-semibold tabular-nums leading-none">{v}</b><span className="text-soft">{l}</span></span></li>)}</ul>
      <Mosaic wide={wide} fromEnd={p.route !== 'start'} names animate state={(n) => states[n]!} onPick={setPick} label="Your wall of 114 surahs" />
      <Dialog open={!!s} onClose={() => setPick(null)} title={s?.en ?? ''}>{s && <div className="grid justify-items-center gap-5 text-center"><GlazeTile n={s.n} size={150} to={states[s.n]!.fill} /><div><p className="arabic-name text-3xl">{s.ar}</p><p className="mt-1 text-soft">{s.meaning}</p></div><p className="text-lg font-semibold tabular-nums">{learnedAyahs(p, s.n)} of {s.ayahs} ayahs</p><Link to={`/surah/${s.n}`} className="btn btn-main w-full !min-h-14 text-lg">Open</Link></div>}</Dialog>
      <Dialog open={share} onClose={() => setShare(false)} title="Show my teacher">{share && <ShareCard link={progressLink(snapshot(p))} title={`${p.name}’s progress`} text={`${p.name}’s Quran progress`} />}</Dialog>
    </div>
  );
}
