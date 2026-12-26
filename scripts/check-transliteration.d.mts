export interface Sound { c: string; opt: boolean; h: boolean; th: boolean }
export function arabicTokens(words: string[]): Sound[];
export function latinTokens(text: string): string[];
export function mismatch(arabic: Sound[], latin: string[]): number;
