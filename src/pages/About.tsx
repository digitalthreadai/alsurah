import { useNavigate } from 'react-router-dom';
import { ArrowLeft, AudioLines, BookOpen, Languages, Mic, ShieldCheck, Type } from 'lucide-react';
const S = [
  { icon: BookOpen, h: 'Arabic', p: 'King Fahd Glorious Quran Printing Complex, Uthmanic Hafs v3.0, with its stop signs and page numbers, through the quran.ws text dataset (CC BY 4.0). Shown in the Complex’s own font, unmodified.' },
  { icon: Languages, h: 'English', p: 'Saheeh International, with Abdullah Yusuf Ali as a second choice. Each ayah is shown exactly as published.' },
  { icon: Type, h: 'Reading help', p: 'A published English-letter guide from alquran.cloud, compared with the Arabic sound by sound. Where the two do not clearly match, it is left out. It is only a rough aid. Learn the sounds from a reciter or teacher.' },
  { icon: AudioLines, h: 'Recitation', p: 'Streamed from Quran.com and EveryAyah.com. Word highlighting uses timings from Quran.com.' },
  { icon: Mic, h: 'Recitation coach', p: 'Tilawa, an open-source model (MIT) that runs on your device. It was made mostly from adult voices, so it can mishear children, and it does not judge tajweed. A teacher has the final say.' },
  { icon: ShieldCheck, h: 'Privacy', p: 'No accounts, ads or tracking. Names, progress and class lists stay on this device. Voices are never uploaded. Homework and progress links carry their details inside the link, so share them only with people you trust. Audio servers see a normal web request, which includes your IP address.' },
];
export default function About() {
  const nav = useNavigate();
  return <div className="mx-auto max-w-3xl px-5 py-6"><button className="btn-icon -ml-2" aria-label="Back" onClick={() => (history.length > 1 ? nav(-1) : nav('/'))}><ArrowLeft /></button><h1 className="mb-6 mt-3 text-3xl sm:text-4xl">Sources and privacy</h1><p className="mb-8 text-lg text-soft">No Quran text, translation or reading help in this app is written or changed by us or by AI. Found a mistake? Please tell your teacher and <a className="font-semibold text-accent underline" href="https://github.com/digitalthreadai/alsurah/issues">report it here</a>.</p><ul className="grid gap-3">{S.map(({ icon: Icon, h, p }) => <li key={h} className="slab flex gap-5 p-5"><Icon className="mt-1 shrink-0 text-accent" size={28} /><div><h2 className="text-xl">{h}</h2><p className="mt-1 text-soft">{p}</p></div></li>)}</ul></div>;
}
