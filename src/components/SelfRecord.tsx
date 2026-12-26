import { useRef, useState } from 'react';
import { Pause, Play, Share2, Square, Voicemail } from 'lucide-react';
import { player } from '@/lib/audio';
import { useRecorder } from '@/lib/recorder';
import { toast } from './ui';

/** Record and listen back. The take is kept in memory only, and gone when the child moves on. */
export function SelfRecord({ name }: { name: string }) {
  const { state, take, start, stop, supported } = useRecorder(), el = useRef<HTMLAudioElement>(null), [on, setOn] = useState(false);
  if (!supported) return null;
  const file = take && new File([take.blob], `${name}.${take.blob.type.includes('mp4') ? 'm4a' : 'webm'}`, { type: take.blob.type });
  const canShare = !!file && !!navigator.canShare?.({ files: [file] });
  return (
    <div className="grid justify-items-center gap-2"><div className="flex items-center gap-2">
      <button className={`btn ${state === 'recording' ? 'bg-bad-wash text-bad' : 'btn-line'}`} onClick={() => { player.stop(); if (state === 'recording') stop(); else void start(); }}>{state === 'recording' ? <Square size={18} fill="currentColor" /> : <Voicemail size={20} />}{state === 'recording' ? 'Stop' : take ? 'Record again' : 'Record myself'}</button>
      {take && <><button className="btn-icon bg-accent-wash text-accent" aria-label={on ? 'Pause my recording' : 'Play my recording'} onClick={() => (on ? el.current?.pause() : void el.current?.play())}>{on ? <Pause fill="currentColor" /> : <Play fill="currentColor" className="ml-0.5" />}</button>
        {canShare && <button className="btn-icon" aria-label="Send my recording" onClick={() => void navigator.share({ files: [file], title: name }).catch((e: Error) => { if (e.name !== 'AbortError') toast('This recording could not be sent.'); })}><Share2 /></button>}
        <audio ref={el} src={take.url} onPlay={() => setOn(true)} onPause={() => setOn(false)} onEnded={() => setOn(false)} /></>}
    </div>{state === 'blocked' && <p role="alert" className="text-sm text-warn">The microphone is blocked. Ask a grown-up to allow it.</p>}</div>
  );
}
