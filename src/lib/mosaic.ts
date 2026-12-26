import type { Glaze } from './types';
/**
 * Star-and-cross tiling, the pattern of Seljuk and Ilkhanid tile walls. Set on a chequerboard, stars and
 * crosses alternate, and 19 by 6 of them give exactly one tile for each of the 114 surahs.
 */
export const LONG = 19, SHORT = 6, PITCH = 100;
const STAR_R = PITCH / Math.SQRT2;
const INNER = STAR_R * (Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8));
/** How far edge stars reach past their cell. */
export const OVERHANG = STAR_R - PITCH / 2;
const pt = (r: number, deg: number, x = 0, y = 0) => [x + r * Math.cos((deg * Math.PI) / 180), y + r * Math.sin((deg * Math.PI) / 180)] as const;
const path = (pts: (readonly [number, number])[]) => `M${pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`;

export const starPath = (scale = 1) => path(Array.from({ length: 16 }, (_, i) => pt((i % 2 ? INNER : STAR_R) * scale, i * 22.5)));
export const crossPath = (() => {
  const pts: (readonly [number, number])[] = [];
  for (let k = 0; k < 4; k++) {
    const t = k * 90, [cx, cy] = pt(PITCH, t);
    pts.push(pt(STAR_R, t + 225, cx, cy), pt(INNER, t + 202.5, cx, cy), pt(STAR_R, t + 180, cx, cy), pt(INNER, t + 157.5, cx, cy));
  }
  return path(pts);
})();
export const STAR = starPath();

const STARS: Glaze[] = ['cobalt', 'turquoise', 'cobalt', 'leaf'];
const CROSSES: Glaze[] = ['saffron', 'turquoise', 'pomegranate', 'turquoise', 'saffron', 'plum'];
export interface Tile { n: number; x: number; y: number; star: boolean; glaze: Glaze; col: number; row: number }

/** Tiles run right to left and top to bottom, the way a mushaf is read, or from An-Nas for children who start there. */
export function layout(wide: boolean, fromEnd = false): { tiles: Tile[]; width: number; height: number } {
  const cols = wide ? LONG : SHORT, rows = wide ? SHORT : LONG;
  const tiles = Array.from({ length: 114 }, (_, i): Tile => {
    const row = Math.floor(i / cols), col = cols - 1 - (i % cols), star = (row + col) % 2 === 0;
    const glaze = star ? STARS[(((col - row) / 2) % 4 + 4) % 4]! : CROSSES[((row + col - 1) / 2 + row) % 6]!;
    return { n: fromEnd ? 114 - i : i + 1, row, col, star, glaze, x: (col + 0.5) * PITCH, y: (row + 0.5) * PITCH };
  });
  // A surah keeps its colour however the wall is arranged.
  if (fromEnd || !wide) for (const t of tiles) t.glaze = BY_SURAH[t.n - 1]!;
  return { tiles, width: cols * PITCH, height: rows * PITCH };
}
const BY_SURAH: Glaze[] = [];
BY_SURAH.push(...layout(true).tiles.map((t) => t.glaze));
export const glazeOf = (n: number): Glaze => layout(true).tiles[n - 1]!.glaze;
