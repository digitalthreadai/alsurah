import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { crossPath, layout, STAR, starPath } from '@/lib/mosaic';
import type { Glaze } from '@/lib/types';

export const Eq = ({ on, className = '' }: { on: boolean; className?: string }) => <span aria-hidden className={`eq ${on ? 'on' : ''} ${className}`}><i /><i /><i /><i /><i /></span>;

export function Ring({ value, size = 64, width = 6, children, label }: { value: number; size?: number; width?: number; children?: ReactNode; label?: string }) {
  const r = (size - width) / 2, c = 2 * Math.PI * r;
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }} {...(label ? { role: 'img', 'aria-label': label } : {})}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--bisque)" strokeWidth={width} /><motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--accent)" strokeWidth={width} strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - Math.min(1, value)) }} transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }} opacity={value > 0 ? 1 : 0} /></svg>
      <span className="relative">{children}</span>
    </span>
  );
}

/** One surah's tile from the wall, filling with glaze from `from` to `to`. */
export function GlazeTile({ n, to, from = 0, size = 72, children }: { n: number; to: number; from?: number; size?: number; children?: ReactNode }) {
  const t = layout(true).tiles[n - 1]!, d = t.star ? STAR : crossPath, id = `gt${n}-${size}`, y = (f: number) => (f >= 1 ? -76 : f <= 0 ? 76 : 66 - 132 * f), light = to >= 1 && t.glaze !== 'saffron';
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="-74 -74 148 148" width={size} height={size} className="absolute inset-0" aria-hidden>
        <defs><clipPath id={id}><path d={d} /></clipPath></defs>
        <path d={d} fill="var(--bisque)" stroke="var(--bisque-line)" strokeWidth="2" />
        <g clipPath={`url(#${id})`}><motion.rect x="-76" width="152" height="152" fill={`var(--g-${t.glaze})`} initial={{ y: y(from) }} animate={{ y: y(to) }} transition={{ duration: 1.1, ease: [0.3, 0.7, 0.2, 1] }} /></g>
        {to >= 1 && t.star && <path d={starPath(0.62)} fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="3" />}
      </svg>
      <span className="relative font-semibold tabular-nums" style={{ fontSize: size * 0.25, color: light ? '#fff' : to >= 1 ? '#10253c' : 'var(--ink)', ...(to > 0 && to < 1 ? { background: 'var(--slab)', borderRadius: 99, padding: '0 .4em', lineHeight: 1.35 } : {}) }}>{children ?? n}</span>
    </span>
  );
}
/** A short burst of little stars, for a finished step. */
export function Burst({ glazes = ['saffron', 'turquoise', 'cobalt', 'pomegranate'] as Glaze[] }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center motion-reduce:hidden">
      {Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2, r = 110 + (i % 3) * 38; return <motion.svg key={i} viewBox="-72 -72 144 144" className="absolute h-5 w-5" initial={{ x: 0, y: 0, scale: 0, opacity: 1 }} animate={{ x: Math.cos(a) * r, y: Math.sin(a) * r, scale: [0, 1.2, 0.8], rotate: 120, opacity: [1, 1, 0] }} transition={{ duration: 1.2, ease: 'easeOut', delay: 0.15 }}><path d={STAR} fill={`var(--g-${glazes[i % glazes.length]})`} /></motion.svg>; })}
    </span>
  );
}
