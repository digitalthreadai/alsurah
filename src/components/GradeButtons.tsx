import { STAR } from '@/lib/mosaic';
import type { Grade } from '@/lib/types';
const G: { g: Grade; label: string; fill: number; tone: string }[] = [
  { g: 'again', label: 'Not yet', fill: 0.18, tone: 'bg-bad-wash text-bad' }, { g: 'hard', label: 'Almost', fill: 0.55, tone: 'bg-warn-wash text-warn' }, { g: 'good', label: 'Got it', fill: 1, tone: 'bg-good-wash text-good' },
];
/** How it went, shown as a tile with more or less glaze on it. */
export function GradeButtons({ onGrade, hint }: { onGrade: (g: Grade) => void; hint?: Grade | null }) {
  return (
    <div className="mx-auto grid w-full max-w-md grid-cols-3 gap-3" role="group" aria-label="How did it go?">
      {G.map(({ g, label, fill, tone }) => <button key={g} onClick={() => onGrade(g)} aria-label={`${label}${hint === g ? ', suggested by the coach' : ''}`} className={`grid justify-items-center gap-2 rounded-3xl px-2 py-4 font-semibold transition-transform active:scale-95 ${tone} ${hint === g ? 'ring-4 ring-current' : ''}`}>
        <svg viewBox="-74 -74 148 148" className="h-12 w-12" aria-hidden><defs><clipPath id={`gr-${g}`}><path d={STAR} /></clipPath></defs><path d={STAR} fill="none" stroke="currentColor" strokeWidth="7" /><rect x="-76" y={74 - 148 * fill} width="152" height="152" fill="currentColor" clipPath={`url(#gr-${g})`} /></svg>{label}</button>)}
    </div>
  );
}
