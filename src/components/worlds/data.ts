import type { ComponentType } from 'react';
import { BookIcon, DomeIcon, LampIcon } from './icons';

/** Three places to watch progress grow. Each is a photoreal render, once with nothing learned and once with everything learned. */
export type WorldId = 'dome' | 'lamps' | 'library';
export interface World {
  id: WorldId; name: string; icon: ComponentType<{ size?: number | string; className?: string }>;
  /** How far one surah's light spreads over its surroundings, as a share of the frame height. */
  spread: number;
  /** How strongly light hangs in the air around it. */
  glow: number;
  /** Extra light on learned surahs, beyond the picture itself. */
  gain: number;
  /** A book is rebound from the foot of the spine upward. Lamps and windows simply brighten. */
  rise: boolean;
  /** What one surah is here, for people who cannot see the picture. */
  piece: string;
  ink: string;
  /** Which way the next surah lies in the picture. */
  onward: 'left' | 'right';
}
export const WORLDS: World[] = [
  { id: 'dome', name: 'Dome', icon: DomeIcon, spread: 0.05, glow: 0.75, gain: 1.24, rise: false, piece: 'window of the dome', ink: '#1b1a1c', onward: 'right' },
  { id: 'lamps', name: 'Lamps', icon: LampIcon, spread: 0.05, glow: 0.6, gain: 1, rise: false, piece: 'lamp in the courtyard', ink: '#161923', onward: 'left' },
  { id: 'library', name: 'Library', icon: BookIcon, spread: 0.05, glow: 0, gain: 1, rise: true, piece: 'book in the library', ink: '#241a13', onward: 'right' },
];
export const worldOf = (id: string | undefined): World => WORLDS.find((w) => w.id === id) ?? WORLDS[0]!;

/** Centre and half size of each surah in the picture, all as shares of its width and height. */
export type Spot = [x: number, y: number, rx: number, ry: number];
export interface Plan { width: number; height: number; spots: Record<number, Spot>; mirror?: Record<number, [number, number]> }
export type Shape = 'tall' | 'wide';
export const asset = (id: WorldId, shape: Shape, part: 'night' | 'lit' | 'id' | 'plan') => `${import.meta.env.BASE_URL}worlds/${id}-${shape}-${part}.${part === 'plan' ? 'json' : part === 'id' ? 'png' : 'webp'}`;
export const thumb = (id: WorldId) => `${import.meta.env.BASE_URL}worlds/${id}-thumb.webp`;
