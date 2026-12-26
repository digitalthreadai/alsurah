import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CalendarDays, Check, Plus, UserRoundPlus } from 'lucide-react';
import { useApp } from '@/store/app';
import { decodeHomework, decodeProgress } from '@/lib/share';
import { surahMeta } from '@/lib/quran';
import { niceDay } from '@/lib/date';
import { Logo, StarTile } from '@/components/Mosaic';
import { GlazeTile } from '@/components/visual';
import { toast } from '@/components/ui';

const Frame = ({ children }: { children: React.ReactNode }) => <div className="mx-auto grid min-h-dvh max-w-lg content-start gap-8 px-5 py-8"><Link to="/" className="flex items-center gap-2 text-xl font-semibold"><Logo />Al Surah</Link>{children}</div>;
const Broken = () => <Frame><div className="slab grid gap-4 p-8 text-center"><h1 className="text-2xl">This link is not complete</h1><p className="text-soft">Part of it is missing. Ask for it to be sent again, or scan the code again.</p><Link to="/" className="btn btn-main">Go to Al Surah</Link></div></Frame>;
export function JoinHomework() {
  const { code = '' } = useParams(), hw = useMemo(() => decodeHomework(code), [code]), { profiles, addHomework } = useApp(), nav = useNavigate();
  useEffect(() => { if (profiles.length) sessionStorage.removeItem('alsurah.next'); }, [profiles.length]);
  if (!hw) return <Broken />;
  const s = surahMeta(hw.surah);
  return <Frame><section className="slab grid justify-items-center gap-3 p-8 text-center"><GlazeTile n={hw.surah} size={130} to={1} /><h1 className="mt-2 text-3xl">{s.en}</h1><p className="text-xl font-semibold text-accent">{hw.from === hw.to ? `Ayah ${hw.from}` : `Ayahs ${hw.from}–${hw.to}`}</p><p className="flex items-center gap-2 text-soft"><CalendarDays size={18} />Due {niceDay(hw.due)}</p>{hw.note && <p className="w-full rounded-2xl bg-plaster px-4 py-3">{hw.note}</p>}<p className="text-sm text-soft">{[hw.className, hw.teacher].filter(Boolean).join(', ')}</p></section>
    <section className="grid gap-3"><h2 className="text-center text-xl">{profiles.length ? 'Who is this for?' : 'Set up your child first'}</h2><div className="flex flex-wrap justify-center gap-3">{profiles.map((p) => { const has = p.homework.some((x) => x.id === hw.id); return <button key={p.id} disabled={has} onClick={() => { addHomework(hw, p.id); toast(`Added to ${p.name}’s day`); nav('/today'); }} className="grid w-28 justify-items-center gap-2 rounded-3xl border-2 border-line bg-slab p-4 disabled:opacity-60"><StarTile glaze={p.glaze} size={60}>{[...p.name][0]}</StarTile><span className="w-full truncate font-semibold">{p.name}</span>{has && <Check size={18} className="text-good" aria-label="Already added" />}</button>; })}<Link to="/start" onClick={() => sessionStorage.setItem('alsurah.next', `/homework/${code}`)} className="grid w-28 place-items-center gap-2 rounded-3xl border-2 border-dashed border-[var(--bisque-line)] p-4 text-soft"><Plus size={34} />Add a child</Link></div></section></Frame>;
}
export function ViewProgress() {
  const { code = '' } = useParams(), shot = useMemo(() => decodeProgress(code), [code]), { classes, attachProgress } = useApp(), nav = useNavigate(), [cls, setCls] = useState(classes[0]?.id ?? '');
  if (!shot) return <Broken />;
  const c = classes.find((x) => x.id === cls), learning = Object.entries(shot.learning), put = (id: string | null) => { attachProgress(cls, id, shot); toast(`${shot.name}’s progress added`); nav(`/class/${cls}`); };
  return <Frame><section className="slab grid gap-5 p-7"><div><h1 className="text-3xl">{shot.name}</h1><p className="text-soft">Sent {niceDay(shot.date)}</p></div><ul className="grid grid-cols-3 gap-3 text-center">{[[shot.memorised.length, 'surahs'], [shot.week, 'new this week'], [shot.streak, 'day streak']].map(([v, l]) => <li key={l} className="rounded-2xl bg-plaster p-3"><b className="block text-3xl font-semibold tabular-nums">{v}</b><span className="text-sm text-soft">{l}</span></li>)}</ul>
    {shot.memorised.length > 0 && <div className="flex flex-wrap gap-1">{shot.memorised.map((n) => <GlazeTile key={n} n={n} size={42} to={1} from={1} />)}</div>}{learning.length > 0 && <ul className="grid gap-1 text-soft">{learning.map(([n, a]) => <li key={n} className="flex justify-between"><span className="text-ink">{surahMeta(Number(n)).en}</span>{a} of {surahMeta(Number(n)).ayahs}</li>)}</ul>}</section>
    {classes.length ? <section className="grid gap-3"><h2 className="text-xl">Add to class</h2>{classes.length > 1 && <select className="field" aria-label="Class" value={cls} onChange={(e) => setCls(e.target.value)}>{classes.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>}<div className="grid gap-2">{c?.students.map((s) => <button key={s.id} className="slab flex items-center gap-3 p-3 text-left font-semibold" onClick={() => put(s.id)}><StarTile glaze={s.glaze} size={42}>{[...s.name][0]}</StarTile>{s.name}</button>)}<button className="btn btn-soft" onClick={() => put(null)}><UserRoundPlus size={20} />Add {shot.name} as a new student</button></div></section> : <Link to="/class" className="btn btn-main">Set up a class</Link>}</Frame>;
}
