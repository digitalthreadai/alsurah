import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ALargeSmall, ArrowLeft, Award, BookOpenText, Check, CheckCheck, ChevronLeft, ChevronRight, EyeOff, GraduationCap, Languages, Pause, Play, Rows3 } from 'lucide-react';
import { useApp, useProfile } from '@/store/app';
import { player, usePlayer } from '@/lib/audio';
import { useSurah } from '@/lib/hooks';
import { ayahKey, isSurah, surahMeta } from '@/lib/quran';
import { learnedAyahs, surahStatus } from '@/lib/plan';
import { AyahText } from '@/components/AyahText';
import { PlayerBar } from '@/components/PlayerBar';
import { GlazeTile } from '@/components/visual';
import { Dialog, Loading, Problem, toast } from '@/components/ui';

export default function Reader() { const n = Number(useParams().n); return isSurah(n) ? <Surah key={n} n={n} /> : <Problem text="That surah does not exist." />; }
function Surah({ n }: { n: number }) {
  const s = surahMeta(n), p = useProfile()!, nav = useNavigate(), { settings, set, setMemorised } = useApp(), { text, error, retry } = useSurah(n), pl = usePlayer(), basmalah = useSurah(1).text?.ayahs[0];
  const [flow, setFlow] = useState(false), [hide, setHide] = useState(false), [peek, setPeek] = useState<Set<string>>(new Set()), [repeat, setRepeat] = useState(1), [ask, setAsk] = useState(false);
  const mine = pl.surah === n, now = mine ? pl.ayah : null, busy = pl.status === 'playing' || pl.status === 'loading', list = useRef<HTMLDivElement>(null);
  const done = learnedAyahs(p, n), status = surahStatus(p, n), known = !!p.memorised[n];
  let next = 1; while (next < s.ayahs && (p.ayahs[ayahKey(n, next)]?.box ?? 0) > 0) next++;
  useEffect(() => { if (now) list.current?.querySelector(`[data-ayah="${now}"]`)?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, [now]);
  if (error) return <Problem text="This surah did not load. Check your connection." onRetry={retry} />;
  const play = (from: number) => player.play({ surah: n, from, to: s.ayahs, each: repeat, basmalah: from === 1 });
  const tools = [
    { on: settings.translation !== 'off', label: 'Translation', icon: Languages, act: () => set({ translation: settings.translation === 'off' ? 'sahih' : 'off' }) },
    { on: hide, label: 'Hide the words', icon: EyeOff, act: () => { setHide(!hide); setPeek(new Set()); } },
    { on: flow, label: flow ? 'Show one ayah at a time' : 'Show as flowing text', icon: flow ? Rows3 : BookOpenText, act: () => setFlow(!flow) },
  ];
  const hiddenOf = (a: { n: number; w: string[] }) => (hide ? new Set(a.w.map((_, i) => i).filter((i) => !peek.has(`${a.n}:${i}`))) : undefined);
  const reveal = (a: number, i: number) => setPeek((k) => new Set(k).add(`${a}:${i}`));
  return (
    <div className="mx-auto max-w-3xl pb-40">
      <header className="mb-5 grid gap-4">
        <div className="flex items-center gap-2"><button className="btn-icon -ml-2" aria-label="All surahs" onClick={() => nav('/surahs')}><ArrowLeft /></button><span className="flex-1" />{n > 1 && <Link className="btn-icon" aria-label={`Previous surah, ${surahMeta(n - 1).en}`} to={`/surah/${n - 1}`}><ChevronLeft /></Link>}{n < 114 && <Link className="btn-icon" aria-label={`Next surah, ${surahMeta(n + 1).en}`} to={`/surah/${n + 1}`}><ChevronRight /></Link>}</div>
        <div className="flex items-center gap-4"><GlazeTile n={n} size={84} to={done / s.ayahs} /><div className="min-w-0 flex-1"><h1 className="text-3xl sm:text-4xl">{s.en}</h1><p className="text-soft">{s.meaning}</p></div><p className="arabic-name text-3xl sm:text-4xl">{s.ar}</p></div>
        <div className="flex gap-3">{!known && <Link to={`/learn/${n}?from=${next}&to=${Math.min(s.ayahs, next + p.pace - 1)}`} className="btn btn-main flex-1"><GraduationCap />{done ? 'Keep learning' : 'Learn'}</Link>}{known && <Link to={`/revise?surah=${n}`} className="btn btn-main flex-1"><CheckCheck />{status === 'fading' ? 'Revise now' : 'Recite from memory'}</Link>}{known && <Link to={`/certificate/${n}`} className="btn btn-line" aria-label="Certificate"><Award /></Link>}<button className={`btn ${known ? 'btn-soft' : 'btn-line'}`} aria-pressed={known} onClick={() => { if (known) setAsk(true); else { setMemorised(n, true); toast(`${s.en} is on your wall`); } }}><Check strokeWidth={3} /><span className="hidden sm:inline">Known</span><span className="sr-only sm:hidden">Known</span></button></div>
        <div className="flex items-center justify-between rounded-2xl border border-line bg-slab p-1"><div className="flex">{tools.map(({ on, label, icon: Icon, act }) => <button key={label} aria-pressed={on} aria-label={label} title={label} onClick={act} className={`grid h-11 w-12 place-items-center rounded-xl ${on ? 'bg-accent-wash text-accent' : 'text-soft'}`}><Icon size={22} /></button>)}</div>
          <label className="flex items-center gap-2 px-3 text-soft"><ALargeSmall size={24} aria-hidden /><span className="sr-only">Arabic text size</span><input type="range" min={26} max={56} step={2} value={settings.arabicSize} onChange={(e) => set({ arabicSize: Number(e.target.value) })} className="h-8 w-28 accent-[var(--accent)]" /></label></div>
      </header>
      {!text ? <Loading /> : <div ref={list}>
        {s.bismillah && basmalah && <p className="quran mb-3 text-center" lang="ar" style={{ '--quran-size': `${settings.arabicSize}px` } as React.CSSProperties}>{basmalah.w.join(' ')}</p>}
        {flow ? <div className="slab px-4 py-6 text-justify sm:px-9 [direction:rtl]">{text.ayahs.map((a) => <span key={a.n} data-ayah={a.n} className={`rounded-xl transition-colors ${now === a.n ? 'bg-accent-wash' : ''}`} onClick={hide ? undefined : () => play(a.n)}><AyahText inline ayah={a} size={settings.arabicSize} now={now === a.n ? pl.word : null} hidden={hiddenOf(a)} onWord={hide ? (i) => reveal(a.n, i) : undefined} /></span>)}</div>
          : <ol className="grid gap-3">{text.ayahs.map((a) => { const on = now === a.n, got = known || (p.ayahs[ayahKey(n, a.n)]?.box ?? 0) > 0; return (
            <li key={a.n} data-ayah={a.n} className={`ayah-row slab p-4 transition-colors sm:p-6 ${on ? '!border-accent !bg-accent-wash' : ''}`}>
              <AyahText ayah={a} size={settings.arabicSize} now={on ? pl.word : null} hidden={hiddenOf(a)} onWord={hide ? (i) => reveal(a.n, i) : undefined} />
              {settings.translit && a.t && !hide && <p className="mt-2 text-accent">{a.t}</p>}{settings.translation !== 'off' && <p className="mt-1.5 text-soft">{settings.translation === 'yusufali' ? a.y : a.e}</p>}
              <div className="mt-2 flex items-center justify-between"><button className="btn-icon -ml-2" aria-label={on && busy ? `Pause ayah ${a.n}` : `Play from ayah ${a.n}`} onClick={() => (on ? player.toggle() : play(a.n))}>{on && busy ? <Pause fill="currentColor" size={22} /> : <Play fill="currentColor" size={22} />}</button><span className="flex items-center gap-2 text-sm font-semibold text-soft">{got && <Check size={18} strokeWidth={3} className="text-good" aria-label="Learned" />}{n}:{a.n}</span></div>
            </li>); })}</ol>}
      </div>}
      <PlayerBar onPlay={() => play(1)} repeat={repeat} setRepeat={setRepeat} />
      <Dialog open={ask} onClose={() => setAsk(false)} title={`Take ${s.en} off the wall?`}><p className="mb-5 text-soft">Progress on this surah will be cleared.</p><div className="grid grid-cols-2 gap-3"><button className="btn btn-line" onClick={() => setAsk(false)}>Keep it</button><button className="btn bg-bad-wash text-bad" onClick={() => { setMemorised(n, false); setAsk(false); }}>Take it off</button></div></Dialog>
    </div>
  );
}
