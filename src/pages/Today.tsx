import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronRight, ClipboardList, Flame, History, Play, RefreshCw, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { useApp, useProfile } from '@/store/app';
import { buildPlan, learnedAyahs, streak, trickyAyahs } from '@/lib/plan';
import { addDays, day, daysBetween, niceDay, parseDay } from '@/lib/date';
import { surahMeta } from '@/lib/quran';
import { GlazeTile, Ring } from '@/components/visual';
import { STAR } from '@/lib/mosaic';

export default function Today() {
  const p = useProfile()!, finish = useApp((s) => s.finishHomework), today = day();
  const plan = useMemo(() => buildPlan(p, today), [p, today]), run = streak(p, today), tricky = trickyAyahs(p).length;
  const log = p.log[today], goal = p.pace, learned = log?.learned ?? 0;
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const revise = plan.recent.length + plan.older.length;
  type Item = { key: string; to: string; icon: typeof Play; title: string; sub: string; visual?: React.ReactNode; extra?: React.ReactNode };
  const items: Item[] = [
    ...plan.homework.map((h): Item => { const late = daysBetween(h.due, today) > 0; return { key: h.id, to: `/learn/${h.surah}?from=${h.from}&to=${h.to}&hw=${h.id}`, icon: ClipboardList, title: `${surahMeta(h.surah).en} ${h.from}${h.to > h.from ? `–${h.to}` : ''}`, sub: `Homework, ${late ? 'was due' : 'due'} ${niceDay(h.due, today)}`, visual: <GlazeTile n={h.surah} size={60} to={learnedAyahs(p, h.surah) / surahMeta(h.surah).ayahs} />, extra: <button className="btn-icon" aria-label={`Mark homework ${surahMeta(h.surah).en} as done`} onClick={() => finish(h.id)}><Check /></button> }; }),
    ...(plan.fresh ? [{ key: 'new', to: `/learn/${plan.fresh.surah}?from=${plan.fresh.from}&to=${plan.fresh.to}`, icon: Sparkles, title: surahMeta(plan.fresh.surah).en, sub: plan.fresh.from === plan.fresh.to ? `New: ayah ${plan.fresh.from}` : `New: ayahs ${plan.fresh.from}–${plan.fresh.to}`, visual: <GlazeTile n={plan.fresh.surah} size={60} to={learnedAyahs(p, plan.fresh.surah) / surahMeta(plan.fresh.surah).ayahs} /> } satisfies Item] : []),
    ...(revise ? [{ key: 'revise', to: '/revise', icon: RefreshCw, title: 'Review', sub: [plan.recent.length ? `${plan.recent.length} ${plan.recent.length === 1 ? 'ayah' : 'ayahs'}` : '', plan.older.length ? `${plan.older.length} ${plan.older.length === 1 ? 'surah' : 'surahs'}` : ''].filter(Boolean).join(', '), visual: <span className="flex -space-x-5">{[...new Set([...plan.recent.map((r) => r.surah), ...plan.older])].slice(0, 3).map((n) => <GlazeTile key={n} n={n} to={1} from={1} size={52} />)}</span> } satisfies Item] : []),
  ];
  const [first, ...rest] = items;
  return (
    <div className="grid gap-6">
      <section className="flex flex-wrap items-center justify-between gap-5">
        <div><p className="text-soft">Assalamu alaikum</p><h1 className="text-3xl sm:text-4xl">{p.name}</h1></div>
        <div className="flex items-center gap-4"><Ring value={Math.min(1, learned / goal)} size={68} label={`${learned} of ${goal} new ayahs today`}><span className="font-semibold tabular-nums">{learned}/{goal}</span></Ring>
          <span className="flex items-center gap-2 rounded-2xl bg-warn-wash px-4 py-3 text-2xl font-semibold text-warn" aria-label={`${run} day streak`}><Flame aria-hidden fill="currentColor" fillOpacity=".25" />{run}</span></div>
      </section>
      <ol className="flex justify-between gap-1" aria-label="This week">{week.map((d) => { const l = p.log[d], on = !!l && l.learned + l.revised + l.asked > 0; return <li key={d} className="grid justify-items-center gap-1 text-sm text-soft"><svg viewBox="-74 -74 148 148" className="h-9 w-9 sm:h-11 sm:w-11" role="img" aria-label={`${niceDay(d, today)}: ${on ? 'practiced' : 'no practice'}`}><path d={STAR} fill={on ? 'var(--g-saffron)' : 'var(--bisque)'} stroke={d === today ? 'var(--accent)' : 'none'} strokeWidth="7" /></svg><span aria-hidden className={d === today ? 'font-semibold text-ink' : ''}>{parseDay(d).toLocaleDateString('en-US', { weekday: 'narrow' })}</span></li>; })}</ol>
      {first ? (
        <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-[2rem] bg-accent text-on-accent">
          <svg aria-hidden viewBox="-72 -72 144 144" className="spin-slow absolute -right-20 -top-24 h-80 w-80 opacity-15"><path d={STAR} fill="currentColor" /></svg>
          <Link to={first.to} className="relative flex items-center gap-4 p-4 sm:gap-6 sm:p-9"><span className="shrink-0 rounded-3xl bg-slab p-2 text-ink sm:p-3">{first.visual}</span><span className="min-w-0 flex-1"><span className="block text-2xl font-semibold leading-tight sm:text-4xl">{first.title}</span><span className="mt-1 block sm:text-lg"><first.icon size={18} aria-hidden className="mr-1.5 inline-block align-[-3px]" />{first.sub}</span></span><span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-on-accent text-accent sm:h-16 sm:w-16"><Play size={28} fill="currentColor" aria-label="Start" /></span></Link>
        </motion.section>
      ) : (
        <motion.section initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="grid justify-items-center gap-4 rounded-[2rem] bg-good-wash px-6 py-12 text-center text-good"><span className="grid h-20 w-20 place-items-center rounded-full bg-good text-plaster"><Check size={44} strokeWidth={3} /></span><h2 className="text-3xl">Alhamdulillah, all done</h2><div className="flex flex-wrap justify-center gap-3"><Link className="btn btn-main" to="/practice">Play a game</Link><Link className="btn btn-line" to="/surahs">Learn more</Link></div></motion.section>
      )}
      {plan.fresh && first?.key === 'new' && <p className="-mt-3 text-center text-soft">{plan.fresh.why}</p>}
      {(rest.length > 0 || tricky > 0) && <ul className="grid gap-3 sm:grid-cols-2">
        {rest.map(({ key, to, icon: Icon, title, sub, visual, extra }, i) => <motion.li key={key} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * (i + 1) }} className="slab flex items-center pr-3"><Link to={to} className="flex min-w-0 flex-1 items-center gap-4 p-4">{visual}<span className="min-w-0 flex-1"><b className="block truncate text-lg font-semibold">{title}</b><span className="block text-soft"><Icon size={15} aria-hidden className="mr-1.5 inline-block align-[-2px]" />{sub}</span></span>{!extra && <ChevronRight className="text-soft" aria-hidden />}</Link>{extra}</motion.li>)}
        {tricky > 0 && <li className="slab"><Link to="/revise?set=tricky" className="flex items-center gap-4 p-4"><span className="grid h-[60px] w-[60px] place-items-center rounded-2xl bg-bad-wash text-bad"><History /></span><span className="flex-1"><b className="block text-lg font-semibold">Tricky ayahs</b><span className="text-soft">{tricky}</span></span><ChevronRight className="text-soft" aria-hidden /></Link></li>}
      </ul>}
    </div>
  );
}
