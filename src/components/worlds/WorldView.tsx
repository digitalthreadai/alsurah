import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import type { World } from './data';
import { asset } from './data';
import { Engine, type Light } from './engine';

interface Props { world: World; lights: Light[]; focus?: number | null; onPick?: (n: number | null) => void; onFail?: () => void; label: string; className?: string; /** A backdrop: fill the space, even if some surahs fall outside it. */ cover?: boolean }
/** One of the three places, lit by whatever has been learned so far. */
export function WorldView({ world, lights, focus = null, onPick, onFail, label, className = '', cover = false }: Props) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), engine = useRef<Engine | null>(null), latest = useRef({ lights, focus, onFail }), still = !!useReducedMotion();
  const [shape, setShape] = useState<'tall' | 'wide' | null>(null), [ready, setReady] = useState(false);
  latest.current = { lights, focus, onFail };
  useEffect(() => {
    const el = box.current!, look = () => { setShape(el.clientWidth / Math.max(1, el.clientHeight) < 0.92 ? 'tall' : 'wide'); engine.current?.redraw(); };
    look(); const ro = new ResizeObserver(look); ro.observe(el); return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (!shape) return; let live = true; setReady(false); let e: Engine;
    try { e = new Engine(canvas.current!, world, shape, still, () => live && latest.current.onFail?.(), cover); } catch { latest.current.onFail?.(); return; }
    e.load(latest.current.lights).then(() => { if (!live) return; engine.current = e; e.set(latest.current.lights); e.focus(latest.current.focus); setReady(true); }).catch(() => { if (live) latest.current.onFail?.(); });
    return () => { live = false; engine.current = null; e.stop(); };
  }, [world, shape, still, cover]);
  useEffect(() => engine.current?.set(lights), [lights]);
  useEffect(() => engine.current?.focus(focus), [focus]);
  return (
    <div ref={box} className={`absolute inset-0 overflow-hidden ${className}`} style={{ background: world.ink }}>
      {shape && <img src={asset(world.id, shape, 'night')} alt="" className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${ready ? 'opacity-0' : 'opacity-70'}`} />}
      <canvas key={`${world.id}-${shape}-${still}`} ref={canvas} role="img" aria-label={label} className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${ready ? '' : 'opacity-0'} ${onPick ? 'cursor-pointer' : ''}`} onClick={onPick && ((ev) => { const n = engine.current?.hit(ev.clientX, ev.clientY) ?? null; onPick(n === focus ? null : n); })} />
    </div>
  );
}
export const canShowWorlds = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
