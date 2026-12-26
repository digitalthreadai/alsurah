import { useId, useMemo } from 'react';
import { crossPath, layout, OVERHANG, STAR, starPath } from '@/lib/mosaic';
import { surahMeta } from '@/lib/quran';
import type { Glaze } from '@/lib/types';

/** 0 is bare clay, 1 is fully glazed. `faded` marks a surah that needs revising. */
export interface TileState { fill: number; faded?: boolean }
interface Props {
  wide: boolean; state: (n: number) => TileState; onPick?: (n: number) => void; onPeek?: (n: number | null) => void;
  names?: boolean; fromEnd?: boolean; animate?: boolean; className?: string; label: string;
}
const HATCH = starPath(0.62);

export function Mosaic({ wide, state, onPick, onPeek, names, fromEnd = false, animate, className = '', label }: Props) {
  const id = useId().replace(/:/g, '');
  const { tiles, width, height } = useMemo(() => layout(wide, fromEnd), [wide, fromEnd]);
  const o = OVERHANG + 3;
  return (
    <svg className={`wall ${animate ? 'fire' : ''} ${className}`} viewBox={`${-o} ${-o} ${width + 2 * o} ${height + 2 * o}`} role={onPick ? 'group' : 'img'} aria-label={label}>
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".42" /><stop offset=".42" stopColor="#fff" stopOpacity=".05" /><stop offset="1" stopColor="#04121f" stopOpacity=".16" /></linearGradient>
        <clipPath id={`${id}star`}><path d={STAR} /></clipPath><clipPath id={`${id}cross`}><path d={crossPath} /></clipPath>
      </defs>
      {tiles.map((t) => {
        const { fill, faded } = state(t.n), d = t.star ? STAR : crossPath, s = surahMeta(t.n), done = fill >= 1;
        const status = done ? (faded ? 'needs revising' : 'memorised') : fill > 0 ? 'being learned' : 'not started';
        const light = done && !faded && t.glaze !== 'saffron';
        return (
          <g key={t.n} transform={`translate(${t.x} ${t.y})`}>
            <g className="tile" style={{ '--d': (width - t.x) * 0.35 + t.row * 60 } as React.CSSProperties}
              {...(onPick ? { role: 'button', tabIndex: 0, 'aria-label': `${s.n}, ${s.en}, ${status}`, onClick: () => onPick(t.n), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(t.n); } } } : {})}
              onPointerEnter={onPeek && (() => onPeek(t.n))} onPointerLeave={onPeek && (() => onPeek(null))} onFocus={onPeek && (() => onPeek(t.n))} onBlur={onPeek && (() => onPeek(null))}>
              <path className="body" d={d} style={{ fill: done ? `var(--g-${t.glaze})` : 'var(--bisque)' }} />
              {!done && <path d={d} fill="none" stroke="var(--bisque-line)" strokeWidth="1.5" transform="scale(.93)" />}
              {fill > 0 && !done && <g clipPath={`url(#${id}${t.star ? 'star' : 'cross'})`}><rect x="-75" width="150" y={75 - 150 * (0.15 + fill * 0.7)} height="150" fill={`var(--g-${t.glaze})`} opacity=".85" /></g>}
              {done && <><path className="shine" d={d} fill={`url(#${id}s)`} transform="scale(.965)" />
                {t.star && !names && <path className="shine" d={HATCH} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="2.5" />}</>}
              {faded && <path className="shine" d={d} fill="var(--plaster)" opacity=".5" transform="scale(.965)" />}
              {names && <g fill={light ? '#fff' : fill > 0.45 && !done ? '#10253c' : done ? '#10253c' : 'var(--ink)'}>
                <text className="label-n" y="1" fontSize="27">{t.n}</text>
                <text className="label-ar" y="22" fontSize={s.ar.replace(/[\u064b-\u065f]/g, '').length > 8 ? 13.5 : 16}>{s.ar.replace(/[\u064b-\u0652]/g, '')}</text>
              </g>}
            </g>
          </g>
        );
      })}
    </svg>
  );
}

export function StarTile({ glaze, children, size = 48, className = '' }: { glaze: Glaze; children?: React.ReactNode; size?: number; className?: string }) {
  return (
    <span className={`relative inline-grid shrink-0 place-items-center ${className}`} style={{ width: size, height: size }} aria-hidden={children ? undefined : true}>
      <svg viewBox="-72 -72 144 144" className="absolute inset-0" aria-hidden><path d={STAR} fill={`var(--g-${glaze})`} /><path d={HATCH} fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="3" /></svg>
      <span className="relative font-display font-semibold" style={{ fontSize: size * 0.36, color: glaze === 'saffron' ? '#10253c' : '#fff' }}>{children}</span>
    </span>
  );
}
export const Logo = ({ size = 36 }: { size?: number }) => (
  <svg viewBox="-72 -72 144 144" width={size} height={size} aria-hidden><path d={STAR} fill="var(--g-cobalt)" /><path d={starPath(0.66)} fill="var(--g-saffron)" /><path d={starPath(0.36)} fill="#fff" /></svg>
);
