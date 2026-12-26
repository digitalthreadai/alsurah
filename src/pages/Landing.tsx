import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Award, BadgeDollarSign, Check, Ear, EyeOff, MegaphoneOff, Mic, MicOff, Pause, Play, Plus, Repeat2, UserRoundX, UsersRound, VolumeOff, WifiOff } from 'lucide-react';
import { useApp, useProfile } from '@/store/app';
import { Logo, Mosaic, StarTile } from '@/components/Mosaic';
import { Eq } from '@/components/visual';
import { crossPath, STAR } from '@/lib/mosaic';
import { AyahText } from '@/components/AyahText';
import { player, usePlayer } from '@/lib/audio';
import { loadSurah, surahMeta } from '@/lib/quran';
import { useSurah } from '@/lib/hooks';
import type { SurahText } from '@/lib/types';

const Ar = ({ children, className = '' }: { children: ReactNode; className?: string }) => <span className={`quran !text-[30px] !leading-none ${className}`} lang="ar" aria-hidden>{children}</span>;
/** The first ayah of Al-Ikhlas, passed in from the bundled mushaf text. */
const steps = (DEMO: string[]) => [
  { icon: Ear, name: 'Listen', scene: <Ar>{DEMO.map((w, i) => <span key={w} className="demo-w demo-word" style={{ animationDelay: `${i - 4}s` }}>{w} </span>)}</Ar> },
  { icon: Repeat2, name: 'Repeat', scene: <span className="flex items-center gap-5"><span className="demo-turn-a grid h-16 w-16 place-items-center rounded-full bg-accent text-on-accent"><Eq on className="text-2xl" /></span><span className="demo-turn-b grid h-16 w-16 place-items-center rounded-full bg-[var(--g-saffron)] text-[#10253c]"><Mic size={28} /></span></span> },
  { icon: EyeOff, name: 'Hide', scene: <Ar>{DEMO.map((w, i) => <span key={w} className="demo-w demo-hide" style={{ animationDelay: `${[0, 1.1, 0.5, 1.6][i]}s` }}>{w}</span>).flatMap((x, i) => [x, <span key={i}> </span>])}</Ar> },
  { icon: Mic, name: 'Recite', scene: <span className="flex items-center gap-2.5" dir="rtl">{DEMO.map((w, i) => <span key={w} className="demo-check grid h-11 w-11 place-items-center rounded-full bg-good-wash text-good" style={{ animationDelay: `${i * 0.45}s` }}><Check size={24} strokeWidth={3} /></span>)}</span> },
];

function TryIt() {
  const [text, setText] = useState<SurahText | null>(null), [hide, setHide] = useState(0);
  const { status, surah, ayah, word, error } = usePlayer();
  useEffect(() => { loadSurah(112).then(setText).catch(() => {}); return () => player.stop(); }, []);
  const mine = surah === 112, busy = mine && (status === 'playing' || status === 'loading' || status === 'gap');
  // The same words go every time, so the slider feels steady rather than random.
  const hidden = useMemo(() => {
    const flat = text?.ayahs.flatMap((a) => a.w.map((_, i) => `${a.n}:${i}`)) ?? [], order = flat.map((k, i) => [k, (i * 7) % flat.length] as const).sort((a, b) => a[1] - b[1]).map(([k]) => k);
    return new Set(order.slice(0, Math.round((hide / 4) * order.length)));
  }, [text, hide]);
  return (
    <div className="slab overflow-hidden shadow-[0_24px_60px_-30px_#10253c66]">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div><h3 className="font-display text-xl">Al-Ikhlas</h3><p className="text-sm text-soft">Surah 112, 4 ayahs</p></div>
        <button className="btn btn-main" onClick={() => (mine ? player.toggle() : player.play({ surah: 112, from: 1, to: 4, basmalah: true }))}>{busy ? <Pause size={20} /> : <Play size={20} />}{busy ? 'Pause' : 'Listen'}</button>
      </div>
      <div className="min-h-64 px-5 py-6 text-center">{text?.ayahs.map((a) => <AyahText key={a.n} ayah={a} size={36} now={mine && ayah === a.n ? word : null} hidden={new Set(a.w.map((_, i) => i).filter((i) => hidden.has(`${a.n}:${i}`)))} />)}</div>
      {mine && error && <p role="alert" className="mx-5 mb-4 rounded-xl bg-warn-wash px-4 py-3 text-sm text-warn">{error}</p>}
      <label className="block border-t border-line bg-plaster px-5 py-4"><span className="mb-2 flex justify-between font-semibold"><span>Hide the words</span><span className="font-normal text-soft">{['All showing', 'A few gone', 'Half gone', 'Nearly there', 'From memory'][hide]}</span></span><input type="range" min={0} max={4} value={hide} onChange={(e) => setHide(Number(e.target.value))} className="h-8 w-full accent-[var(--accent)]" /></label>
    </div>
  );
}

const PROMISES = [
  { icon: BadgeDollarSign, name: 'Free' }, { icon: MegaphoneOff, name: 'No ads' }, { icon: UserRoundX, name: 'No accounts' }, { icon: VolumeOff, name: 'No music' }, { icon: MicOff, name: 'Voices stay private' }, { icon: WifiOff, name: 'Text works offline' },
];
const FAQ = [
  ['Where does the Quran text come from?', 'The Arabic is the King Fahd Complex mushaf text (Hafs), in its own font. The English is Saheeh International. Nothing is written or edited by us or by AI.'],
  ['Can the coach replace a teacher?', 'No. It notices missed or changed words, but it can mishear young children and does not judge tajweed. A teacher has the final say.'],
  ['What do you know about my child?', 'Nothing. Names and progress stay on your device. Audio streams from public Quran servers, which only see a normal web request.'],
  ['What if we lose the device?', 'Save a backup file from Settings, and open it on any other device.'],
] as const;

/** Memory fades between revisions and fades more slowly each time: the idea behind the daily plan. */
function MemoryCurve() {
  const hits = [60, 130, 240, 410], g = ['#ff7f82', '#f3b226', '#35c9c3', '#8fb1ff'];
  const seg = hits.map((x, i) => { const end = hits[i + 1] ?? 620, drop = [96, 74, 50, 26][i]!; return `M${x} 40C${x + (end - x) * 0.3} ${40 + drop * 0.75} ${x + (end - x) * 0.6} ${40 + drop} ${end} ${40 + drop}`; });
  return (
    <svg viewBox="0 0 640 170" className="w-full" role="img" aria-label="Each revision makes the memory last longer">
      {seg.map((d, i) => <motion.path key={d} d={d} fill="none" stroke={g[i]} strokeWidth="5" strokeLinecap="round" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true, margin: '-80px' }} transition={{ duration: 0.7, delay: i * 0.55 }} />)}
      {hits.map((x, i) => <motion.g key={x} initial={{ opacity: 0, scale: 0 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true, margin: '-80px' }} transition={{ delay: i * 0.55, type: 'spring', stiffness: 260, damping: 16 }} style={{ transformOrigin: `${x}px 40px` }}><g transform={`translate(${x} 40) scale(.36)`}><path d={STAR} fill={g[i]} /></g></motion.g>)}
    </svg>
  );
}
function SchoolVisuals() {
  const [qr, setQr] = useState('');
  useEffect(() => { void import('qrcode').then((m) => m.default.toDataURL(location.href.split('#')[0]!, { margin: 0, width: 300, color: { dark: '#10253c', light: '#ffffff' } })).then(setQr).catch(() => {}); }, []);
  const rows = [['A', 'cobalt', 3], ['Y', 'saffron', 2], ['Z', 'pomegranate', 1], ['M', 'leaf', 3]] as const;
  return (
    <div className="mt-10 grid gap-4 md:grid-cols-3">
      <figure className="slab p-6"><div className="grid h-52 content-center gap-3.5" aria-hidden>{rows.map(([l, g, n], i) => <motion.div key={l} className="flex items-center gap-3" initial={{ opacity: 0, x: -18 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.12 }}><StarTile glaze={g} size={38}>{l}</StarTile><span className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--bisque)]"><motion.span className="block h-full rounded-full" style={{ background: `var(--g-${g})` }} initial={{ width: 0 }} whileInView={{ width: `${n * 30}%` }} viewport={{ once: true }} transition={{ delay: 0.3 + i * 0.12, duration: 0.8 }} /></span><Check size={20} strokeWidth={3} className={n > 1 ? 'text-good' : 'text-[var(--bisque-line)]'} /></motion.div>)}</div><figcaption className="mt-5 text-lg font-semibold">Hear every student</figcaption></figure>
      <figure className="slab p-6"><div className="grid h-52 place-items-center"><div className="relative rounded-2xl bg-white p-3.5 shadow-lg">{qr && <img src={qr} alt="QR code that opens Al Surah" className="h-36 w-36" />}<motion.span aria-hidden className="absolute inset-x-2 h-1 rounded-full bg-[var(--g-pomegranate)] motion-reduce:hidden" animate={{ top: ['8%', '90%', '8%'] }} transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }} /></div></div><figcaption className="mt-5 text-lg font-semibold">Homework by QR code</figcaption></figure>
      <figure className="slab p-6"><div className="grid h-52 place-items-center" aria-hidden><motion.div initial={{ rotate: -7, y: 14 }} whileInView={{ rotate: -2, y: 0 }} viewport={{ once: true }} className="w-56 overflow-hidden rounded-lg bg-white shadow-lg"><div className="flex">{Array.from({ length: 7 }, (_, i) => <svg key={i} viewBox="-50 -50 100 100" className="w-full"><path d={i % 2 ? crossPath : STAR} fill={`var(--g-${['cobalt', 'saffron', 'turquoise', 'pomegranate'][i % 4]})`} transform="scale(.94)" /></svg>)}</div><div className="grid place-items-center gap-2 px-4 py-5"><Award size={34} className="text-[#1f50c0]" /><span className="h-2.5 w-28 rounded-full bg-[#10253c]" /><span className="h-2 w-20 rounded-full bg-[#d3dfe6]" /></div></motion.div></div><figcaption className="mt-5 text-lg font-semibold">Print certificates</figcaption></figure>
    </div>
  );
}

export default function Landing() {
  const profile = useProfile(), hasClass = useApp((s) => s.classes.length > 0), nav = useNavigate(), demo = useSurah(112).text?.ayahs[0]?.w ?? [];
  const [peek, setPeek] = useState<number | null>(null), go = profile ? '/today' : '/start', meta = peek ? surahMeta(peek) : null;
  return (
    <div className="overflow-x-clip">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
        <span className="flex items-center gap-2.5 text-xl font-semibold tracking-tight"><Logo />Al Surah</span>
        <nav aria-label="Site" className="flex items-center gap-1 sm:gap-3"><a href="#schools" onClick={(e) => { e.preventDefault(); document.getElementById('schools')?.scrollIntoView(); }} className="hidden rounded-xl px-3 py-2 font-semibold text-soft hover:text-ink sm:block">For schools</a><Link to={go} className="btn btn-soft">{profile ? `Open ${profile.name}’s day` : 'Open the app'}</Link></nav>
      </header>
      <main>
        <section className="mx-auto max-w-6xl px-5 pb-8 pt-8 sm:pt-14">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div><h1 className="text-[clamp(2.7rem,7.4vw,5.6rem)] font-semibold leading-[1] tracking-[-.045em]">Learn a surah.<br /><span className="text-[var(--g-cobalt)]">Light up a tile.</span></h1><p className="mt-5 text-lg text-soft sm:text-xl">Quran memorisation for children and their teachers.</p></div>
            <div className="flex flex-wrap gap-3"><Link to={go} className="btn btn-main !min-h-14 px-7 text-lg">{profile ? 'Keep learning' : 'Start learning'}<ArrowRight size={20} /></Link><Link to="/class" className="btn btn-line !min-h-14 px-6 text-lg"><UsersRound size={20} />{hasClass ? 'My class' : 'Teachers'}</Link></div>
          </div>
        </section>
        <section aria-label="Wall of 114 surahs" className="relative">
          <div dir="rtl" className="overflow-x-auto px-3 py-3 [scrollbar-width:none] sm:px-6"><div dir="ltr" className="mx-auto w-[1080px] max-w-[1500px] md:w-full"><Mosaic wide animate state={() => ({ fill: 1 })} onPeek={setPeek} onPick={(n) => nav(profile ? `/surah/${n}` : '/start')} label="A tiled wall with one tile for every surah of the Quran" /></div></div>
          <p aria-hidden className="mx-auto mt-3 flex h-8 max-w-6xl items-center justify-center gap-3 px-5 text-center text-soft">{meta ? <><b className="font-semibold text-ink">{meta.n}. {meta.en}</b><span className="arabic-name text-lg text-ink">{meta.ar}</span><span className="hidden sm:inline">{meta.meaning}, {meta.ayahs} ayahs</span></> : '114 surahs, 114 tiles'}</p>
        </section>
        <section className="mx-auto max-w-6xl px-5 py-20 lg:py-24">
          <h2 className="text-3xl sm:text-5xl">By heart, in four steps</h2>
          <ol className="mt-9 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">{steps(demo).map(({ icon: Icon, name, scene }, i) => <motion.li key={name} initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ delay: i * 0.1, duration: 0.45 }} className="slab overflow-hidden"><div className="grid h-36 place-items-center bg-accent-wash/60">{scene}</div><h3 className="flex items-center gap-2.5 px-5 py-4 text-lg"><Icon size={22} className="text-accent" />{name}</h3></motion.li>)}</ol>
          <div className="mx-auto mt-14 max-w-2xl"><TryIt /></div>
        </section>
        <section className="bg-[#10253c] text-white"><div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-20 lg:grid-cols-2"><h2 className="text-3xl sm:text-5xl">Smart revision, before it fades</h2><MemoryCurve /></div></section>
        <section id="schools" className="mx-auto max-w-6xl px-5 py-20 lg:py-24">
          <div className="flex flex-wrap items-end justify-between gap-5"><h2 className="text-3xl sm:text-5xl">For weekend Quran schools</h2><Link to="/class" className="btn btn-main">{hasClass ? 'Open my class' : 'Set up a class'}<ArrowRight size={20} /></Link></div>
          <SchoolVisuals />
        </section>
        <section className="mx-auto max-w-6xl px-5 pb-20">
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 border-y border-line py-10 sm:grid-cols-3 lg:grid-cols-6">{PROMISES.map(({ icon: Icon, name }) => <li key={name} className="grid justify-items-center gap-3 text-center font-semibold"><Icon size={32} strokeWidth={1.75} className="text-accent" />{name}</li>)}</ul>
          <div className="mx-auto mt-12 max-w-3xl divide-y divide-line">{FAQ.map(([q, a]) => <details key={q} className="group py-3"><summary className="flex min-h-12 list-none items-center justify-between gap-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">{q}<Plus aria-hidden className="shrink-0 text-accent transition-transform group-open:rotate-45" /></summary><p className="pb-3 pt-1 text-soft">{a}</p></details>)}</div>
        </section>
      </main>
      <footer className="border-t border-line bg-slab"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-soft"><span className="flex items-center gap-2.5"><Logo size={26} />Al Surah</span><nav aria-label="Footer" className="flex gap-5 font-semibold"><Link to="/about" className="py-2 hover:text-ink">Sources</Link><Link to="/about" className="py-2 hover:text-ink">Privacy</Link><Link to="/class" className="py-2 hover:text-ink">Teachers</Link></nav></div></footer>
    </div>
  );
}
