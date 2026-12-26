import { pad3 } from './quran';

export interface Reciter {
  id: string; name: string; style: string;
  /** Tried in order. The word timings belong to the first one only. */
  sources: ((surah: number, ayah: number) => string)[];
  timed: boolean;
  forKids?: string;
}
const everyayah = (folder: string) => (s: number, a: number) => `https://everyayah.com/data/${folder}/${pad3(s)}${pad3(a)}.mp3`;
const quranCom = (folder: string) => (s: number, a: number) => `https://verses.quran.com/${folder}/mp3/${pad3(s)}${pad3(a)}.mp3`;

export const RECITERS: Reciter[] = [
  { id: 'husary-teacher', name: 'Mahmoud Khalil Al-Husary', style: 'Teaching pace', timed: false, forKids: 'Slow and very clear. Best for learning.', sources: [everyayah('Husary_Muallim_128kbps')] },
  { id: 'minshawi-kids', name: 'Mohamed Siddiq Al-Minshawi', style: 'With children repeating', timed: false, forKids: 'Children repeat after the reciter.', sources: [everyayah('Minshawy_Teacher_128kbps')] },
  { id: 'alafasy', name: 'Mishary Rashid Alafasy', style: 'Murattal', timed: true, sources: [quranCom('Alafasy'), everyayah('Alafasy_128kbps'), everyayah('Alafasy_64kbps')] },
  { id: 'husary', name: 'Mahmoud Khalil Al-Husary', style: 'Murattal', timed: false, sources: [everyayah('Husary_128kbps'), everyayah('Husary_64kbps')] },
  { id: 'minshawi', name: 'Mohamed Siddiq Al-Minshawi', style: 'Murattal', timed: false, sources: [everyayah('Minshawy_Murattal_128kbps')] },
  { id: 'abdulbasit', name: 'Abdul Basit Abdus-Samad', style: 'Murattal', timed: false, sources: [everyayah('Abdul_Basit_Murattal_192kbps'), everyayah('Abdul_Basit_Murattal_64kbps')] },
  { id: 'sudais', name: 'Abdur-Rahman As-Sudais', style: 'Murattal', timed: false, sources: [everyayah('Abdurrahmaan_As-Sudais_192kbps'), everyayah('Abdurrahmaan_As-Sudais_64kbps')] },
];
export const DEFAULT_RECITER = 'alafasy';
export const reciterById = (id: string): Reciter => RECITERS.find((r) => r.id === id) ?? RECITERS.find((r) => r.id === DEFAULT_RECITER)!;
