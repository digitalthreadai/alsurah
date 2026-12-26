/** Local calendar day as YYYY-MM-DD, so a streak follows the family's own midnight. */
export const day = (d: Date = new Date()): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parseDay = (s: string): Date => { const [y = 1970, m = 1, d = 1] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s: string, n: number): string => { const d = parseDay(s); d.setDate(d.getDate() + n); return day(d); };
export const daysBetween = (a: string, b: string): number => Math.round((parseDay(b).getTime() - parseDay(a).getTime()) / 86_400_000);
export const isDay = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && day(parseDay(s)) === s;
export const niceDay = (s: string, today = day()): string => {
  const diff = daysBetween(today, s);
  if (diff === 0) return 'today';
  if (diff === 1) return 'tomorrow';
  if (diff === -1) return 'yesterday';
  return parseDay(s).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
};
