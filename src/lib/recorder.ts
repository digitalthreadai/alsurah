import { useCallback, useEffect, useRef, useState } from 'react';

/** Records one take in memory. Nothing is saved or uploaded unless the family chooses to share the file. */
export function useRecorder() {
  const [state, setState] = useState<'idle' | 'recording' | 'ready' | 'blocked'>('idle');
  const [take, setTake] = useState<{ url: string; blob: Blob } | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const url = useRef<string | null>(null);
  const alive = useRef(true);
  const supported = typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

  const clear = useCallback(() => { if (url.current) URL.revokeObjectURL(url.current); url.current = null; setTake(null); setState('idle'); }, []);
  const start = useCallback(async () => {
    clear();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) { stream.getTracks().forEach((t) => t.stop()); return; }
      const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((t) => MediaRecorder.isTypeSupported(t));
      const r = new MediaRecorder(stream, type ? { mimeType: type } : undefined), chunks: Blob[] = [];
      r.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (!alive.current) return;
        const blob = new Blob(chunks, { type: r.mimeType });
        url.current = URL.createObjectURL(blob);
        setTake({ url: url.current, blob }); setState('ready');
      };
      r.start(); rec.current = r; setState('recording');
    } catch { setState('blocked'); }
  }, [clear]);
  const stop = useCallback(() => { if (rec.current?.state === 'recording') rec.current.stop(); }, []);
  useEffect(() => { alive.current = true; return () => { alive.current = false; if (rec.current?.state === 'recording') rec.current.stop(); if (url.current) URL.revokeObjectURL(url.current); }; }, []);
  return { state, take, start, stop, clear, supported };
}
