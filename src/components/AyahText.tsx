import { memo } from 'react';
import { ayahMark } from '@/lib/quran';
import type { Ayah } from '@/lib/types';
import type { WordState } from '@/lib/coach';

interface Props {
  ayah: Ayah; now?: number | null; size?: number;
  /** Word positions hidden for recall, counted from 0. */
  hidden?: Set<number>; onWord?: (i: number) => void; marks?: Record<string, WordState>; inline?: boolean;
}
/** Quran text, always rendered straight from the bundled mushaf data. */
export const AyahText = memo(function AyahText({ ayah, now, size, hidden, onWord, marks, inline }: Props) {
  const Tag = inline ? 'span' : 'p';
  return (
    <Tag className="quran" lang="ar" dir="rtl" style={size ? ({ '--quran-size': `${size}px` } as React.CSSProperties) : undefined}>
      {ayah.w.map((w, i) => {
        const hid = hidden?.has(i);
        return <span key={i}><span className={`w ${now === i ? 'now' : ''} ${hid ? 'hid' : ''} ${marks?.[`${ayah.n}:${i + 1}`] ?? ''} ${onWord ? 'cursor-pointer' : ''}`} aria-hidden={hid || undefined} onClick={onWord && (() => onWord(i))}>{w}</span>{' '}</span>;
      })}
      <span className="mark" aria-label={`ayah ${ayah.n}`}>{ayahMark(ayah.n)}</span>{' '}
    </Tag>
  );
});
