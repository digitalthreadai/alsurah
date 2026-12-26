import { create } from 'zustand';
import { pad3, surahMeta } from './quran';
import { reciterById } from './reciters';

export type PlayStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'gap' | 'error';
export interface PlayRequest {
  surah: number; from: number; to: number;
  /** Times each ayah is played before moving on. */
  each?: number;
  /** Times the whole range is played. */
  rounds?: number;
  /** Silence after each play, as a multiple of the ayah's own length, so the child can repeat it. */
  echo?: number;
  /** Play the basmalah first when starting from ayah 1. */
  basmalah?: boolean;
  startAt?: number;
  onDone?: () => void;
}
interface PlayerState {
  status: PlayStatus; surah: number | null;
  /** 0 is the basmalah before ayah 1. */
  ayah: number | null;
  word: number | null; time: number; duration: number; take: number; request: PlayRequest | null; error: string | null;
  reciter: string; speed: number;
}
export const usePlayer = create<PlayerState>(() => ({
  status: 'idle', surah: null, ayah: null, word: null, time: 0, duration: 0, take: 1, request: null, error: null, reciter: 'alafasy', speed: 1,
}));
const set = usePlayer.setState, get = usePlayer.getState;

type Timing = Record<string, [number, number][]>;
const timings = new Map<string, Promise<Timing | null>>();
function loadTiming(reciter: string, surah: number) {
  const key = `${reciter}/${surah}`;
  let hit = timings.get(key);
  if (!hit) {
    hit = fetch(`${import.meta.env.BASE_URL}data/timing/${reciter}/${pad3(surah)}.json`)
      .then((r) => (r.ok && r.headers.get('content-type')?.includes('json') ? (r.json() as Promise<Timing>) : null)).catch(() => null);
    timings.set(key, hit);
  }
  return hit;
}

/** How long a source may take to start before the next one is tried. */
const START_TIMEOUT = 12_000;

class Player {
  private el: HTMLAudioElement | null = null;
  private warm: HTMLAudioElement | null = null;
  /** Bumped by every new command, so late events from an earlier one are ignored. */
  private run = 0;
  private gap = 0; private startTimer = 0; private frame = 0;
  private source = 0; private round = 1;
  private timing: [number, number][] | null = null;
  private cancelled = false;

  private audio() {
    if (this.el) return this.el;
    const el = new Audio();
    el.preload = 'auto';
    el.addEventListener('timeupdate', () => set({ time: el.currentTime, duration: Number.isFinite(el.duration) ? el.duration : 0 }));
    el.addEventListener('loadedmetadata', () => { el.playbackRate = get().speed; set({ duration: Number.isFinite(el.duration) ? el.duration : 0 }); });
    el.addEventListener('playing', () => { if (this.cancelled) { el.pause(); return; } clearTimeout(this.startTimer); set({ status: 'playing', error: null }); this.follow(); });
    el.addEventListener('ended', () => this.ended());
    el.addEventListener('error', () => { if (el.getAttribute('src')) this.failed(); });
    // Headphones unplugged, a phone call, or the lock screen: keep the buttons truthful.
    el.addEventListener('pause', () => { if (!el.ended && get().status === 'playing') set({ status: 'paused' }); });
    return (this.el = el);
  }

  play(request: PlayRequest) {
    const total = surahMeta(request.surah).ayahs;
    const from = Math.max(1, Math.min(request.from, total)), to = Math.max(from, Math.min(request.to, total));
    this.round = 1;
    const start = request.startAt ?? (request.basmalah && from === 1 && surahMeta(request.surah).bismillah ? 0 : from);
    set({ request: { ...request, from, to }, surah: request.surah, take: 1 });
    this.load(start);
  }

  private load(ayah: number) {
    const { request, reciter } = get();
    if (!request) return;
    clearTimeout(this.gap);
    this.source = 0; this.timing = null; this.cancelled = false;
    const run = ++this.run;
    set({ ayah, status: 'loading', time: 0, duration: 0, word: null, error: null });
    const r = reciterById(reciter);
    if (r.timed) void loadTiming(r.id, ayah === 0 ? 1 : request.surah).then((t) => { if (run === this.run) this.timing = t?.[ayah === 0 ? 1 : ayah] ?? null; });
    this.start();
    this.announce();
  }

  private url(ayah: number, source: number) {
    const { request, reciter } = get();
    const make = reciterById(reciter).sources[source];
    if (!make || !request) return null;
    return ayah === 0 ? make(1, 1) : make(request.surah, ayah);
  }

  private start() {
    const url = this.url(get().ayah!, this.source);
    if (!url) return this.giveUp();
    const el = this.audio(), run = this.run, source = this.source;
    clearTimeout(this.startTimer);
    this.startTimer = window.setTimeout(() => { if (run === this.run && source === this.source && get().status === 'loading') this.failed(); }, START_TIMEOUT);
    el.src = url;
    el.playbackRate = get().speed;
    el.play().catch((e: unknown) => {
      if (run !== this.run || source !== this.source) return;
      // The browser wants a tap first. That is not a broken file, so do not burn through the other sources.
      if (e instanceof DOMException && e.name === 'NotAllowedError') { clearTimeout(this.startTimer); set({ status: 'paused' }); }
      else if (e instanceof DOMException && e.name === 'NotSupportedError') this.failed();
    });
  }

  private failed() {
    const { status } = get();
    if (status === 'idle' || status === 'error') return;
    const failedSource = this.source;
    queueMicrotask(() => { if (failedSource !== this.source) return; this.source++; this.start(); });
  }

  private giveUp() {
    clearTimeout(this.startTimer); clearTimeout(this.gap);
    this.el?.pause();
    set({ status: 'error', word: null, error: navigator.onLine ? 'This recitation did not load. Try again, or pick another reciter in Settings.' : 'You are offline. Connect to the internet to hear this ayah, then try again.' });
  }

  private ended() {
    const { request, ayah, take, duration, speed } = get();
    if (!request || ayah === null) return;
    set({ word: null });
    const run = this.run;
    const next = () => {
      if (run !== this.run) return;
      if (ayah > 0 && take < (request.each ?? 1)) { set({ take: take + 1 }); return this.load(ayah); }
      set({ take: 1 });
      if (ayah < request.to) return this.load(ayah === 0 ? request.from : ayah + 1);
      if (this.round < (request.rounds ?? 1)) { this.round++; return this.load(request.from); }
      this.stop(); request.onDone?.();
    };
    const wait = ayah > 0 && request.echo ? (duration / speed) * 1000 * request.echo + 400 : 250;
    if (request.echo && ayah > 0) set({ status: 'gap' });
    this.gap = window.setTimeout(next, wait);
    if (ayah < request.to) this.preload(ayah === 0 ? request.from : ayah + 1);
  }

  private preload(ayah: number) {
    const url = this.url(ayah, this.source);
    if (!url) return;
    this.warm ??= new Audio(); this.warm.preload = 'auto'; this.warm.src = url;
  }

  private follow() {
    cancelAnimationFrame(this.frame);
    const tick = () => {
      const el = this.el;
      if (!el || get().status !== 'playing') return;
      if (this.timing && this.source === 0) {
        const ms = el.currentTime * 1000;
        let w: number | null = null;
        for (let i = 0; i < this.timing.length; i++) if (ms >= this.timing[i]![0]) w = i;
        if (w !== get().word) set({ word: w });
      }
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  toggle() {
    const { status, request, ayah } = get();
    if (status === 'playing') { this.el?.pause(); set({ status: 'paused' }); }
    else if (status === 'gap') { clearTimeout(this.gap); this.run++; set({ status: 'paused' }); }
    // Still loading on a slow connection: cancel it, and load afresh on the next tap.
    else if (status === 'loading') { this.run++; clearTimeout(this.startTimer); this.el?.pause(); this.cancelled = true; set({ status: 'paused' }); }
    else if ((status === 'paused' || status === 'error') && request && ayah !== null) {
      if (status === 'paused' && !this.cancelled && this.el && !this.el.ended && this.el.currentTime > 0) void this.el.play().catch(() => this.load(ayah));
      else this.load(ayah);
    }
  }
  step(by: 1 | -1) {
    const { request, ayah } = get();
    if (!request || ayah === null) return;
    const to = ayah + by;
    if (to >= 1 && to <= surahMeta(request.surah).ayahs) { set({ take: 1, request: { ...request, from: Math.min(request.from, to), to: Math.max(request.to, to) } }); this.load(to); }
  }
  seek(fraction: number) { if (this.el && Number.isFinite(this.el.duration)) this.el.currentTime = Math.max(0, Math.min(1, fraction)) * this.el.duration; }
  configure(o: { reciter?: string; speed?: number }) {
    const changed = o.reciter !== undefined && o.reciter !== get().reciter;
    set(o);
    if (this.el && o.speed) this.el.playbackRate = o.speed;
    const { status, ayah } = get();
    if (changed && ayah !== null && (status === 'playing' || status === 'loading' || status === 'error')) this.load(ayah);
    else if (changed && status !== 'idle') this.stop();
  }
  stop() {
    this.run++; clearTimeout(this.gap); clearTimeout(this.startTimer); cancelAnimationFrame(this.frame);
    set({ status: 'idle', surah: null, ayah: null, word: null, time: 0, duration: 0, request: null, error: null, take: 1 });
    if (this.el) { this.el.pause(); this.el.removeAttribute('src'); this.el.load(); }
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'none';
  }
  private announce() {
    if (!('mediaSession' in navigator)) return;
    const { surah, ayah, reciter } = get();
    if (surah === null) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: `${surahMeta(surah).en}${ayah ? `, ayah ${ayah}` : ''}`, artist: reciterById(reciter).name, album: 'Al Surah' });
    navigator.mediaSession.setActionHandler('play', () => this.toggle());
    navigator.mediaSession.setActionHandler('pause', () => this.toggle());
    navigator.mediaSession.setActionHandler('nexttrack', () => this.step(1));
    navigator.mediaSession.setActionHandler('previoustrack', () => this.step(-1));
  }
}
export const player = new Player();
