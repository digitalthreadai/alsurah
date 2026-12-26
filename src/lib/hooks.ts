import { useEffect, useState, useSyncExternalStore } from 'react';
import { loadSurah } from './quran';
import type { SurahText } from './types';
export const useMedia = (q: string) => useSyncExternalStore((cb) => { const m = matchMedia(q); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); }, () => matchMedia(q).matches);
export function useSurah(n: number) {
  const [state, setState] = useState<{ n: number; text: SurahText | null; error: boolean }>({ n, text: null, error: false }), [tries, setTries] = useState(0);
  useEffect(() => { let live = true; setState({ n, text: null, error: false }); loadSurah(n).then((text) => live && setState({ n, text, error: false }), () => live && setState({ n, text: null, error: true })); return () => { live = false; }; }, [n, tries]);
  return { text: state.n === n ? state.text : null, error: state.error, retry: () => setTries((t) => t + 1) };
}
