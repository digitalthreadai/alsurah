import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, ArrowUpNarrowWide as Short, ListOrdered, Undo2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { GLAZES, legacyProgress, useApp } from '@/store/app';
import { Logo, StarTile } from '@/components/Mosaic';
import { GlazeTile } from '@/components/visual';
import { JUZ_AMMA, SURAHS } from '@/lib/quran';
import type { Glaze, Profile } from '@/lib/types';

const ROUTES: { id: Profile['route']; name: string; hint: string; icon: typeof Short }[] = [
  { id: 'end', name: 'From An-Nas', hint: '114, 113, 112…', icon: Undo2 }, { id: 'short', name: 'Shortest first', hint: '108, 103, 110…', icon: Short }, { id: 'start', name: 'From Al-Baqarah', hint: '1, 2, 3…', icon: ListOrdered },
];
export default function Start() {
  const add = useApp((s) => s.addProfile), any = useApp((s) => s.profiles.length > 0), nav = useNavigate();
  const [old] = useState(() => (any ? null : legacyProgress()));
  const [step, setStep] = useState(0), [name, setName] = useState(''), [glaze, setGlaze] = useState<Glaze>(old?.glaze ?? 'cobalt');
  const [route, setRoute] = useState<Profile['route']>('end'), [pace, setPace] = useState(2), [known, setKnown] = useState<Set<number>>(() => new Set(old?.memorised ?? []));
  const [all, setAll] = useState(() => (old?.memorised ?? []).some((n) => n !== 1 && n < 78));
  const [done, setDone] = useState(false);
  if (done) { const next = sessionStorage.getItem('alsurah.next'); return <Navigate to={next ?? '/today'} replace />; }
  const list = all ? SURAHS : [SURAHS[0]!, ...[...JUZ_AMMA].reverse()];
  const finish = () => { add({ name, glaze, pace, route, memorised: [...known] }); setDone(true); };
  const panels = [
    <form key="who" className="grid gap-8" onSubmit={(e) => { e.preventDefault(); if (name.trim()) setStep(1); }}>
      <div className="grid justify-items-center gap-6"><motion.div key={glaze} initial={{ rotate: -20, scale: 0.85 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 14 }}><StarTile glaze={glaze} size={116}>{[...name.trim()][0]?.toUpperCase() ?? ''}</StarTile></motion.div>
        <div role="radiogroup" aria-label="Colour" className="flex flex-wrap justify-center gap-2">{GLAZES.map((g) => <button key={g} type="button" role="radio" aria-checked={g === glaze} aria-label={g} onClick={() => setGlaze(g)} className="grid h-12 w-12 place-items-center rounded-full" style={{ background: `var(--g-${g})`, color: g === 'saffron' ? '#10253c' : '#fff' }}>{g === glaze && <Check strokeWidth={3} />}</button>)}</div></div>
      <div><label className="label text-center !text-xl" htmlFor="name">What’s your name?</label><input id="name" className="field !min-h-14 text-center text-xl" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="off" autoFocus required /></div>
      <button className="btn btn-main !min-h-14 text-lg" disabled={!name.trim()}>Next<ArrowRight /></button>
    </form>,
    <div key="known" className="grid gap-5">
      <h1 className="text-center text-2xl sm:text-3xl">Tap the surahs you know</h1>
      {old && <p className="rounded-2xl bg-good-wash px-4 py-3 text-center font-semibold text-good">Your {old.memorised.length} surahs came with you</p>}
      <div className="grid max-h-[52dvh] grid-cols-3 gap-2 overflow-y-auto rounded-3xl border border-line bg-slab p-3 sm:grid-cols-5">{list.map((s) => { const on = known.has(s.n); return <button key={s.n} aria-pressed={on} onClick={() => setKnown((k) => { const n = new Set(k); if (on) n.delete(s.n); else n.add(s.n); return n; })} className="grid justify-items-center gap-1 rounded-2xl p-2 hover:bg-plaster"><GlazeTile n={s.n} to={on ? 1 : 0} from={on ? 1 : 0} size={58} /><span className="text-sm font-semibold">{s.en}</span></button>; })}</div>
      {!all && <button className="btn btn-soft" onClick={() => setAll(true)}>Show all 114</button>}
      <button className="btn btn-main !min-h-14 text-lg" onClick={() => setStep(2)}>{known.size ? `Next, ${known.size} known` : 'None yet'}<ArrowRight /></button>
    </div>,
    <div key="plan" className="grid gap-8">
      <div><h1 className="mb-4 text-center text-2xl sm:text-3xl">Where shall we start?</h1><div role="radiogroup" aria-label="Order" className="grid gap-3">{ROUTES.map(({ id, name: n, hint, icon: Icon }) => <button key={id} role="radio" aria-checked={route === id} onClick={() => setRoute(id)} className={`flex items-center gap-4 rounded-3xl border-2 bg-slab p-4 text-left ${route === id ? 'border-accent' : 'border-line'}`}><span className={`grid h-12 w-12 place-items-center rounded-2xl ${route === id ? 'bg-accent text-on-accent' : 'bg-plaster text-soft'}`}><Icon /></span><span className="flex-1"><b className="block text-lg font-semibold">{n}</b><span className="text-soft tabular-nums">{hint}</span></span>{route === id && <Check className="text-accent" strokeWidth={3} />}</button>)}</div></div>
      <div><h2 className="mb-4 text-center text-xl">New ayahs a day</h2><div role="radiogroup" aria-label="New ayahs a day" className="grid grid-cols-4 gap-2">{[1, 2, 3, 5].map((n) => <button key={n} role="radio" aria-checked={pace === n} onClick={() => setPace(n)} className={`rounded-2xl border-2 py-3 text-2xl font-semibold ${pace === n ? 'border-accent bg-accent text-on-accent' : 'border-line bg-slab'}`}>{n}</button>)}</div></div>
      <button className="btn btn-main !min-h-14 text-lg" onClick={finish}>Bismillah<ArrowRight /></button>
    </div>,
  ];
  return (
    <div className="min-h-dvh" data-glaze={glaze}><div className="mx-auto max-w-xl px-5 pb-10 pt-5">
      <header className="mb-8 flex items-center justify-between"><button className="btn-icon" aria-label="Back" onClick={() => (step ? setStep(step - 1) : nav(any ? '/settings' : '/'))}><ArrowLeft /></button><div className="flex gap-2" role="img" aria-label={`Step ${step + 1} of 3`}>{[0, 1, 2].map((i) => <span key={i} className={`h-2.5 rounded-full transition-all ${i === step ? 'w-9 bg-accent' : 'w-2.5 bg-[var(--bisque-line)]'}`} />)}</div><Logo /></header>
      <AnimatePresence mode="wait" initial={false}><motion.div key={step} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.22 }}>{panels[step]}</motion.div></AnimatePresence>
    </div></div>
  );
}
