import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { useProfile } from '@/store/app';
import { crossPath, STAR } from '@/lib/mosaic';
import { isSurah, surahMeta } from '@/lib/quran';
import { day, parseDay } from '@/lib/date';
import { Problem } from '@/components/ui';
import { GlazeTile } from '@/components/visual';

const Band = () => <svg viewBox="0 0 2100 118" className="block w-full" aria-hidden>{Array.from({ length: 21 }, (_, i) => <path key={i} transform={`translate(${i * 100 + 50} 59) scale(.94)`} d={i % 2 ? crossPath : STAR} fill={`var(--g-${['cobalt', 'saffron', 'turquoise', 'pomegranate', 'cobalt', 'turquoise', 'leaf', 'saffron'][i % 8]})`} />)}</svg>;
export default function Certificate() {
  const n = Number(useParams().n), p = useProfile()!, nav = useNavigate(), [school, setSchool] = useState(''), [teacher, setTeacher] = useState('');
  if (!isSurah(n) || !p.memorised[n]) return <Problem text="A certificate appears once the whole surah is memorised." onRetry={() => nav('/wall')} />;
  const s = surahMeta(n), date = parseDay(p.memorised[n].at || day()).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  return (
    <div className="grid gap-6">
      <div className="no-print flex flex-wrap items-end gap-3"><button className="btn-icon" aria-label="Back" onClick={() => nav(-1)}><ArrowLeft /></button><label className="min-w-40 flex-1"><span className="label">School</span><input className="field" value={school} onChange={(e) => setSchool(e.target.value)} maxLength={60} /></label><label className="min-w-40 flex-1"><span className="label">Teacher</span><input className="field" value={teacher} onChange={(e) => setTeacher(e.target.value)} maxLength={60} /></label><button className="btn btn-main" onClick={() => print()}><Printer size={20} />Print</button></div>
      <article data-theme="light" className="certificate overflow-hidden rounded-3xl bg-white text-[#10253c] shadow-xl print:rounded-none print:shadow-none"><Band />
        <div className="grid justify-items-center gap-3 px-6 py-8 text-center sm:py-12"><GlazeTile n={n} size={110} to={1} from={1} /><p className="mt-2 text-lg text-[#4b6177]">This certifies that</p><p className="text-4xl font-semibold tracking-tight sm:text-6xl">{p.name}</p><p className="text-lg text-[#4b6177]">has memorised</p><p className="text-3xl font-semibold sm:text-4xl">Surah {s.en}</p><p className="arabic-name text-3xl">{s.ar}</p><p className="text-[#4b6177]">{date}</p>
          <div className="mt-8 grid w-full max-w-xl grid-cols-2 gap-10"><p className="border-t-2 border-[#b9c8d2] pt-2 text-[#4b6177]">{teacher || 'Teacher'}</p><p className="border-t-2 border-[#b9c8d2] pt-2 text-[#4b6177]">{school || 'School'}</p></div></div><Band /></article>
    </div>
  );
}
