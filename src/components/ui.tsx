import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { create } from 'zustand';

export function Dialog({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} aria-labelledby={id} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className={`m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] ${wide ? 'max-w-2xl' : 'max-w-md'} overflow-y-auto rounded-[1.6rem] bg-slab p-0 text-ink shadow-2xl backdrop:bg-[#07121ecc] open:rise`}>
      {open && <div className="p-5 sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-3"><h2 id={id} className="text-2xl">{title}</h2><button className="btn-icon -mr-2 -mt-1" onClick={onClose} aria-label="Close"><X size={22} /></button></div>
        {children}
      </div>}
    </dialog>
  );
}

interface ToastState { text: string | null; key: number }
const useToast = create<ToastState>(() => ({ text: null, key: 0 }));
let timer = 0;
export const toast = (text: string) => { clearTimeout(timer); useToast.setState((s) => ({ text, key: s.key + 1 })); timer = window.setTimeout(() => useToast.setState({ text: null }), 3800); };
export function Toaster() {
  const { text, key } = useToast();
  return <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-28 z-50 flex justify-center px-4 md:bottom-8">{text && <p key={key} className="rise rounded-2xl bg-ink px-5 py-3 text-center font-medium text-plaster shadow-xl">{text}</p>}</div>;
}
export const Bar = ({ value, label }: { value: number; label: string }) => (
  <div role="progressbar" aria-label={label} aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100} className="h-3 overflow-hidden rounded-full bg-[var(--bisque)]"><div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${value * 100}%` }} /></div>
);
export function Choice<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: ReactNode; hint?: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => <button key={o.value} type="button" role="radio" aria-checked={o.value === value} title={o.hint} className="chip" onClick={() => onChange(o.value)}>{o.label}</button>)}
    </div>
  );
}
export const Loading = ({ what = 'Loading' }: { what?: string }) => <p role="status" className="py-20 text-center text-soft">{what}…</p>;
export function Problem({ text, onRetry }: { text: string; onRetry?: () => void }) {
  return <div role="alert" className="slab mx-auto my-10 max-w-md p-6 text-center"><p className="mb-4">{text}</p>{onRetry && <button className="btn btn-main" onClick={onRetry}>Try again</button>}</div>;
}
