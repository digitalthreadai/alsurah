import { useState } from 'react';
import { AudioLines, Gauge, Pause, Play, Repeat, SkipBack, SkipForward, X } from 'lucide-react';
import { player, usePlayer } from '@/lib/audio';
import { RECITERS } from '@/lib/reciters';
import { useApp } from '@/store/app';
import { Choice, Dialog } from './ui';
import { Eq } from './visual';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export function AudioOptions({ open, onClose, repeat, setRepeat }: { open: boolean; onClose: () => void; repeat?: number; setRepeat?: (n: number) => void }) {
  const { settings, set } = useApp();
  return (
    <Dialog open={open} onClose={onClose} title="Audio"><div className="grid gap-6">
      <div role="radiogroup" aria-label="Reciter" className="grid gap-2">{RECITERS.map((r) => <button key={r.id} role="radio" aria-checked={settings.reciter === r.id} onClick={() => set({ reciter: r.id })} className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left ${settings.reciter === r.id ? 'border-accent bg-accent-wash' : 'border-line'}`}><Eq on={settings.reciter === r.id} className="text-accent" /><span className="flex-1"><b className="block font-semibold">{r.name}</b><span className="text-sm text-soft">{r.forKids ?? r.style}</span></span></button>)}</div>
      <div><p className="label flex items-center gap-2"><Gauge size={18} />Speed</p><Choice label="Speed" value={settings.speed} onChange={(speed) => set({ speed })} options={[0.5, 0.75, 1, 1.25].map((v) => ({ value: v, label: `${v}×` }))} /></div>
      {setRepeat && <div><p className="label flex items-center gap-2"><Repeat size={18} />Repeat each ayah</p><Choice label="Repeat each ayah" value={repeat ?? 1} onChange={setRepeat} options={[1, 2, 3, 5, 10].map((v) => ({ value: v, label: `${v}×` }))} /></div>}
    </div></Dialog>
  );
}
export function PlayerBar({ onPlay, repeat, setRepeat }: { onPlay: () => void; repeat: number; setRepeat: (n: number) => void }) {
  const s = usePlayer(), [open, setOpen] = useState(false), live = s.status !== 'idle', busy = s.status === 'playing' || s.status === 'loading' || s.status === 'gap';
  return (
    <div className="no-print fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 px-3 pb-2 md:bottom-0 md:left-60 md:pb-5">
      <div className="mx-auto max-w-2xl rounded-3xl border border-line bg-slab p-2.5 shadow-[0_12px_40px_-12px_#10253c55]">
        {s.error && <p role="alert" className="mb-2 rounded-2xl bg-warn-wash px-4 py-2.5 text-sm text-warn">{s.error}</p>}
        {live && !s.error && <div className="flex items-center gap-3 px-2 pb-1 text-sm tabular-nums text-soft"><span>{clock(s.time)}</span><input type="range" aria-label="Position in ayah" min={0} max={100} value={s.duration ? (s.time / s.duration) * 100 : 0} onChange={(e) => player.seek(Number(e.target.value) / 100)} className="h-8 flex-1 accent-[var(--accent)]" /><span>{clock(s.duration)}</span></div>}
        <div className="flex items-center justify-between gap-1">
          <button className="btn-icon" aria-label="Reciter, speed and repeat" onClick={() => setOpen(true)}><AudioLines /></button>
          <div className="flex items-center gap-2"><button className="btn-icon" aria-label="Previous ayah" disabled={!live} onClick={() => player.step(-1)}><SkipBack fill="currentColor" /></button>
            <button className="grid h-14 w-14 place-items-center rounded-full bg-accent text-on-accent" aria-label={busy ? 'Pause' : 'Play'} onClick={() => (live ? player.toggle() : onPlay())}>{busy ? <Pause fill="currentColor" className={s.status === 'loading' ? 'animate-pulse' : ''} /> : <Play fill="currentColor" className="ml-0.5" />}</button>
            <button className="btn-icon" aria-label="Next ayah" disabled={!live} onClick={() => player.step(1)}><SkipForward fill="currentColor" /></button></div>
          {live ? <button className="btn-icon" aria-label="Stop" onClick={() => player.stop()}><X /></button> : <button className="btn-icon relative" aria-label={`Repeat each ayah, now ${repeat} times`} onClick={() => setRepeat(repeat === 1 ? 3 : repeat === 3 ? 5 : 1)}><Repeat />{repeat > 1 && <span className="absolute right-0 top-0 grid h-5 w-5 place-items-center rounded-full bg-accent text-xs font-semibold text-on-accent">{repeat}</span>}</button>}
        </div>
      </div>
      <AudioOptions open={open} onClose={() => setOpen(false)} repeat={repeat} setRepeat={setRepeat} />
    </div>
  );
}
