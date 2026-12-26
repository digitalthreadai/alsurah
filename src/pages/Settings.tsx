import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AudioLines, BookText, ChevronRight, Download, FolderUp, Info, Moon, Plus, Sun, SunMoon, Trash2, UsersRound } from 'lucide-react';
import { exportBackup, GLAZES, readBackup, useApp, useProfile } from '@/store/app';
import { day } from '@/lib/date';
import { reciterById } from '@/lib/reciters';
import { StarTile } from '@/components/Mosaic';
import { AudioOptions } from '@/components/PlayerBar';
import { Choice, Dialog, toast } from '@/components/ui';

export const saveFile = (name: string, data: string, type: string) => { const a = document.createElement('a'), url = URL.createObjectURL(new Blob([data], { type })); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000); };
const Toggle = ({ on, label, onChange }: { on: boolean; label: string; onChange: (v: boolean) => void }) => <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${on ? 'bg-accent' : 'bg-[var(--bisque-line)]'}`}><span className={`absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-6' : ''}`} /></button>;
export default function Settings() {
  const { profiles, settings, set, select, editProfile, removeProfile, restore } = useApp(), p = useProfile()!, nav = useNavigate(), file = useRef<HTMLInputElement>(null), [audio, setAudio] = useState(false), [gone, setGone] = useState(false), [incoming, setIncoming] = useState<ReturnType<typeof readBackup> | null>(null);
  return (
    <div className="mx-auto grid max-w-2xl gap-8">
      <h1 className="text-3xl sm:text-4xl">Settings</h1>
      <section aria-label="Children" className="flex flex-wrap gap-3">{profiles.map((x) => <button key={x.id} aria-pressed={x.id === p.id} onClick={() => select(x.id)} className={`grid w-24 justify-items-center gap-2 rounded-3xl border-2 bg-slab p-3 ${x.id === p.id ? 'border-accent' : 'border-line'}`}><StarTile glaze={x.glaze} size={56}>{[...x.name][0]}</StarTile><span className="w-full truncate text-center font-semibold">{x.name}</span></button>)}<Link to="/start" className="grid w-24 place-items-center rounded-3xl border-2 border-dashed border-[var(--bisque-line)] text-soft" aria-label="Add a child"><Plus size={32} /></Link></section>
      <section className="slab grid gap-6 p-5" aria-label={p.name}>
        <div><label className="label" htmlFor="pn">Name</label><input id="pn" key={p.id} className="field" defaultValue={p.name} maxLength={40} onBlur={(e) => { const name = e.target.value.trim(); if (name) editProfile(p.id, { name }); else e.target.value = p.name; }} /></div>
        <div role="radiogroup" aria-label="Colour" className="grid max-w-sm grid-cols-6 gap-3">{GLAZES.map((g) => <button key={g} role="radio" aria-checked={g === p.glaze} aria-label={g} onClick={() => editProfile(p.id, { glaze: g })} className={`aspect-square w-full max-w-12 rounded-full ${g === p.glaze ? 'ring-4 ring-ink ring-offset-2 ring-offset-slab' : ''}`} style={{ background: `var(--g-${g})` }} />)}</div>
        <div><p className="label">New ayahs a day</p><Choice label="New ayahs a day" value={p.pace} onChange={(pace) => editProfile(p.id, { pace })} options={[1, 2, 3, 5].map((v) => ({ value: v, label: v }))} /></div>
        <div><p className="label">Order</p><Choice label="Order" value={p.route} onChange={(route) => editProfile(p.id, { route })} options={[{ value: 'end', label: 'From An-Nas' }, { value: 'short', label: 'Shortest first' }, { value: 'start', label: 'From Al-Baqarah' }]} /></div>
      </section>
      <section className="slab divide-y divide-line">
        <button className="flex w-full items-center gap-4 p-5 text-left" onClick={() => setAudio(true)}><AudioLines className="text-accent" /><span className="flex-1"><b className="block font-semibold">Reciter</b><span className="text-soft">{reciterById(settings.reciter).name}, {reciterById(settings.reciter).style.toLowerCase()}</span></span><ChevronRight className="text-soft" /></button>
        <div className="grid gap-3 p-5"><p className="flex items-center gap-4 font-semibold"><BookText className="text-accent" />English</p><Choice label="Translation" value={settings.translation} onChange={(translation) => set({ translation })} options={[{ value: 'sahih', label: 'Saheeh International' }, { value: 'yusufali', label: 'Yusuf Ali' }, { value: 'off', label: 'Off' }]} /></div>
        <div className="flex items-center gap-4 p-5"><span aria-hidden className="w-6 text-center text-lg font-semibold text-accent">Aa</span><span className="flex-1 font-semibold">Reading help in English letters</span><Toggle label="Reading help in English letters" on={settings.translit} onChange={(translit) => set({ translit })} /></div>
        <div className="flex items-center justify-between gap-4 p-5"><p className="font-semibold">Screen</p><div role="radiogroup" aria-label="Screen" className="flex rounded-2xl bg-plaster p-1">{([['light', Sun], ['dark', Moon], ['auto', SunMoon]] as const).map(([v, Icon]) => <button key={v} role="radio" aria-checked={settings.theme === v} aria-label={v} onClick={() => set({ theme: v })} className={`grid h-11 w-12 place-items-center rounded-xl ${settings.theme === v ? 'bg-slab text-accent shadow' : 'text-soft'}`}><Icon size={22} /></button>)}</div></div>
      </section>
      <section className="grid gap-3 sm:grid-cols-2"><button className="btn btn-line" onClick={() => { saveFile(`al-surah-backup-${day()}.json`, exportBackup(), 'application/json'); toast('Backup saved'); }}><Download size={20} />Save a backup</button><button className="btn btn-line" onClick={() => file.current?.click()}><FolderUp size={20} />Open a backup</button>
        <input ref={file} type="file" accept="application/json,.json" className="hidden" aria-label="Backup file" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; try { setIncoming(readBackup(await f.text())); } catch (x) { toast((x as Error).message); } }} />
        <Link to="/class" className="btn btn-line"><UsersRound size={20} />Teachers</Link><Link to="/about" className="btn btn-line"><Info size={20} />Sources and privacy</Link></section>
      <button className="btn mx-auto text-bad" onClick={() => setGone(true)}><Trash2 size={20} />Remove {p.name}</button>
      <AudioOptions open={audio} onClose={() => setAudio(false)} />
      <Dialog open={gone} onClose={() => setGone(false)} title={`Remove ${p.name}?`}><p className="mb-5 text-soft">All of {p.name}’s progress on this device will be deleted. Save a backup first if you might want it.</p><div className="grid grid-cols-2 gap-3"><button className="btn btn-line" onClick={() => setGone(false)}>Keep</button><button className="btn bg-bad-wash text-bad" onClick={() => { const lastOne = profiles.length === 1; removeProfile(p.id); setGone(false); if (lastOne) nav('/'); }}>Remove</button></div></Dialog>
      <Dialog open={!!incoming} onClose={() => setIncoming(null)} title="Open this backup?">{incoming && <><p className="mb-5 text-soft">It has {incoming.profiles.length} {incoming.profiles.length === 1 ? 'child' : 'children'} and {incoming.classes.length} {incoming.classes.length === 1 ? 'class' : 'classes'}. It replaces everything now on this device.</p><div className="grid grid-cols-2 gap-3"><button className="btn btn-line" onClick={() => setIncoming(null)}>Cancel</button><button className="btn btn-main" onClick={() => { restore(incoming); setIncoming(null); toast('Backup opened'); }}>Replace</button></div></>}</Dialog>
    </div>
  );
}
