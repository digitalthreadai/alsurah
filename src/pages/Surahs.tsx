import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpNarrowWide, Check, CircleDashed, Hourglass, ListOrdered, RefreshCw, Search, Undo2 } from 'lucide-react';
import { useProfile } from '@/store/app';
import { searchSurahs, SURAHS } from '@/lib/quran';
import { learnedAyahs, surahStatus, type SurahStatus } from '@/lib/plan';
import { GlazeTile } from '@/components/visual';

const FILTERS: { id: SurahStatus | 'all'; label: string; icon: typeof Check }[] = [{ id: 'all', label: 'All', icon: ListOrdered }, { id: 'learning', label: 'Learning', icon: Hourglass }, { id: 'memorised', label: 'Known', icon: Check }, { id: 'fading', label: 'Revise', icon: RefreshCw }, { id: 'new', label: 'New', icon: CircleDashed }];
const SORTS = [{ id: 'order', label: 'Mushaf order', icon: ListOrdered }, { id: 'reverse', label: 'From An-Nas', icon: Undo2 }, { id: 'short', label: 'Shortest first', icon: ArrowUpNarrowWide }] as const;
export default function Surahs() {
  const p = useProfile()!, [q, setQ] = useState(''), [filter, setFilter] = useState<SurahStatus | 'all'>('all'), [sort, setSort] = useState<(typeof SORTS)[number]['id']>(p.route === 'end' ? 'reverse' : p.route === 'short' ? 'short' : 'order');
  const list = useMemo(() => { const base = sort === 'reverse' ? [...SURAHS].reverse() : sort === 'short' ? [...SURAHS].sort((a, b) => a.words - b.words) : SURAHS; return searchSurahs(q, base).filter((s) => filter === 'all' || surahStatus(p, s.n) === filter); }, [q, filter, sort, p]);
  return (
    <div className="grid gap-5">
      <h1 className="text-3xl sm:text-4xl">Surahs</h1>
      <div className="flex gap-2"><label className="relative flex-1"><span className="sr-only">Search surahs</span><Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-soft" size={20} /><input type="search" className="field !pl-12" placeholder="Name or number" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <div role="radiogroup" aria-label="Order" className="flex rounded-2xl border border-line bg-slab p-0.5">{SORTS.map(({ id, label, icon: Icon }) => <button key={id} role="radio" aria-checked={sort === id} aria-label={label} title={label} onClick={() => setSort(id)} className={`grid h-11 w-11 place-items-center rounded-xl ${sort === id ? 'bg-accent-wash text-accent' : 'text-soft'}`}><Icon size={20} /></button>)}</div></div>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" role="group" aria-label="Show">{FILTERS.map(({ id, label, icon: Icon }) => <button key={id} aria-pressed={filter === id} className="chip" onClick={() => setFilter(id)}><Icon size={16} />{label}</button>)}</div>
      {list.length === 0 && <div className="grid justify-items-center gap-3 py-16 text-soft"><Search size={40} /><p>No surahs here</p><button className="btn btn-soft" onClick={() => { setQ(''); setFilter('all'); }}>Show all</button></div>}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{list.map((s) => { const done = learnedAyahs(p, s.n), st = surahStatus(p, s.n); return (
        <li key={s.n}><Link to={`/surah/${s.n}`} className="slab flex items-center gap-4 p-3.5 transition-transform hover:-translate-y-0.5 active:scale-[.98]"><GlazeTile n={s.n} size={58} to={done / s.ayahs} from={done / s.ayahs} /><span className="min-w-0 flex-1"><b className="block truncate text-lg font-semibold">{s.en}</b><span className="flex items-center gap-1.5 text-sm text-soft">{st === 'fading' ? <><RefreshCw size={14} className="text-warn" /><span className="text-warn">Time to revise</span></> : st === 'learning' ? `${done} of ${s.ayahs}` : `${s.ayahs} ayahs`}</span></span><span className="arabic-name text-xl">{s.ar}</span></Link></li>); })}</ul>
    </div>
  );
}
