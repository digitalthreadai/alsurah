/**
 * Compares a published transliteration with the bundled Arabic, sound by sound, for every ayah.
 * Ayahs that disagree go into scripts/sources/transliteration-withheld.json and are not shown in
 * the app. Nothing is corrected here: a doubtful reading aid is left out, never rewritten.
 *
 *   node scripts/check-transliteration.mjs [--write] [--show=40] [--surah=112]
 */
import fs from 'node:fs';
const CONS = { ب: 'b', ت: 't', ث: 's', ج: 'j', خ: 'K', د: 'd', ذ: 'z', ر: 'r', ز: 'z', س: 's', ش: 'S', ص: 's', ض: 'd', ط: 't', ظ: 'z', غ: 'G', ف: 'f', ق: 'q', ك: 'k', ل: 'l', م: 'm', ن: 'n', ة: 't' };
const isMark = (c) => /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u08d0-\u08ff\u0640]/.test(c);
const VOWEL = { '\u064e': 'A', '\u0670': 'A', '\u0650': 'I', '\u064f': 'U', '\u064b': 'A', '\u08f0': 'A', '\u0657': 'A', '\u064d': 'I', '\u08f2': 'I', '\u0656': 'I', '\u064c': 'U', '\u08f1': 'U', '\u065e': 'U', '\u06e7': 'I' };
/** The letters that open some surahs are recited by name. */
const NAMES = { ا: 'AlIf', ل: 'lAm', م: 'mIm', ر: 'rA', ص: 'sAd', ق: 'qAf', ن: 'nUn', ط: 'tA', س: 'sIn', ح: 'A', ع: 'AIn', ه: 'A', ي: 'A', ك: 'kAf' };
const TANWEEN = /[\u064b-\u064d\u08f0-\u08f2\u0656\u0657\u065e]/, PAUSE = /[\u06d6\u06d7\u06d8\u06da\u06db]/;
/** Tokens: { c: sound, opt: recitation may drop it, h: an h-sound follows, so "s h" may be printed "sh" }. */
export function arabicTokens(words) {
  const letters = [];
  words.forEach((w, wi) => { for (const c of w.replace(/\u0640(?=[^\u0621-\u064a]{0,2}\u0654)/g, 'ء')) { if (isMark(c)) { if (letters.length) letters.at(-1).m += c; } else letters.push({ c, m: '', wi }); } });
  const spelled = new Set(words.map((w, i) => (/[\u064b-\u0652\u06e1\u0670\u08f0-\u08f2]/.test(w) ? -1 : i)).filter((i) => i >= 0 && letters.filter((l) => l.wi === i).every((l) => NAMES[l.c])));
  const out = [], push = (c, opt = false, h = false, th = false) => {
    // Two of the same vowel with nothing between them are usually printed once.
    if ('AIU'.includes(c)) { const p = out.findLast((t) => !t.opt); if (p?.c === c) opt = true; } else if (out.at(-1)?.c === c) return;
    out.push({ c, opt, h, th });
  };
  letters.forEach((l, i) => {
    if (spelled.has(l.wi)) return [...NAMES[l.c]].forEach((x) => push(x, x === 'n'));
    const next = letters[i + 1], voweled = [...l.m].some((x) => VOWEL[x]), doubled = l.m.includes('\u0651'), nextDoubled = !!next?.m.includes('\u0651');
    const k = CONS[l.c], paused = !next || (next.wi !== l.wi && PAUSE.test(l.m + words[l.wi]));
    if (l.c === 'ٱ') push('V', true);
    else if (k) {
      if (l.c === 'ة') push('t', true);
      else if (l.c === 'ن' && !voweled) { push('n', true); push('m', true); if (next?.c === 'ي') push('I', true); if (next?.c === 'و') push('U', true); }
      else push(k, !voweled && !doubled && nextDoubled, !!next && 'هحة'.includes(next.c), l.c === 'ث');
    } else if ('يو'.includes(l.c) && (!voweled || doubled)) push(l.c === 'ي' ? 'I' : 'U', true);
    for (const x of l.m) if (VOWEL[x]) push(VOWEL[x], paused && x !== '\u0670');
    if (TANWEEN.test(l.m)) { for (const x of ['n', 'm', 'r', 'l']) push(x, true); if ((next?.c === 'ا' || next?.c === 'ى' ? letters[i + 2] : next)?.c === 'ي') push('I', true); }
    if (/[\u06e2\u06ed]/.test(l.m)) { push('n', true); push('m', true); }
    if ('أا'.includes(l.c) && l.m.includes('\u0653') && !voweled) push('A');
    if (TANWEEN.test(l.m) && next?.c === 'ٱ') push('I', true);
  });
  return out;
}
export function latinTokens(text) {
  const s = text.toLowerCase().replace(/[’‘`]/g, "'"), out = [], add = (c) => { if (c !== out.at(-1)) out.push(c); };
  for (let i = 0; i < s.length; i++) {
    const two = s.slice(i, i + 2), k = { kh: 'K', sh: 'S', gh: 'G', th: 'H', dh: 'D' }[two];
    if (k) { add(k); i++; } else if (s[i] === 'a') add('A'); else if ('ie'.includes(s[i])) add('I'); else if ('uo'.includes(s[i])) add('U');
    else if ('btjdrzsfqklmng'.includes(s[i])) add(s[i]); else if (!/[hwy' ;:,.!\-\n]/.test(s[i])) add('?');
  }
  return out;
}
const same = (a, l) => a.c === l || (a.th && l === 'H') || (a.c === 'V' && 'AIU'.includes(l)) || (a.h && ((a.c === 's' && l === 'S') || (a.c === 'd' && l === 'D') || (a.c === 't' && l === 'H') || (a.c === 'k' && l === 'K')));
export function mismatch(a, l) {
  let prev = l.map((_, j) => j + 1); prev.unshift(0);
  for (const t of a) { const cur = [prev[0] + (t.opt ? 0 : 1)]; for (let j = 1; j <= l.length; j++) cur[j] = Math.min(prev[j] + (t.opt ? 0 : 1), cur[j - 1] + 1, prev[j - 1] + (same(t, l[j - 1]) ? 0 : 1)); prev = cur; }
  return prev[l.length];
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const src = JSON.parse(fs.readFileSync('scripts/sources/en.transliteration.json', 'utf8')), arg = (n) => process.argv.find((x) => x.startsWith(`--${n}=`))?.split('=')[1];
  let i = 0; const bad = [];
  for (let n = 1; n <= 114; n++) for (const a of JSON.parse(fs.readFileSync(`public/data/surah/${String(n).padStart(3, '0')}.json`, 'utf8')).ayahs) {
    const t = src[i++].data;
    const d = mismatch(arabicTokens(a.w), latinTokens(t)); if (d) bad.push([`${n}:${a.n}`, d, t, a.w.join(' ')]);
  }
  const h = {}; for (const b of bad) h[Math.min(b[1], 9)] = (h[Math.min(b[1], 9)] ?? 0) + 1;
  console.log('checked', i, 'withheld', bad.length, h, 'in 1 and 78-114:', bad.filter((b) => { const s = parseInt(b[0]); return s === 1 || s > 77; }).length);
  for (const b of bad.filter((x) => x[1] >= Number(arg('worst') ?? 99))) console.log(b[0], b[1], '|', b[2].slice(0, 110), '|', b[3].slice(0, 110));
  const only = arg('surah'), show = Number(arg('show') ?? 0);
  if (only) for (const b of bad.filter((x) => only === 'kids' ? parseInt(x[0]) === 1 || parseInt(x[0]) > 77 : x[0].startsWith(`${only}:`))) console.log(b.join(' | '));
  if (show) for (const b of bad.filter((x) => x[2].length < 90).filter((_, k, all) => k % Math.ceil(all.length / show) === 0)) console.log(b.join(' | '));
  if (process.argv.includes('--write')) fs.writeFileSync('scripts/sources/transliteration-withheld.json', JSON.stringify(bad.map((b) => b[0])) + '\n');
}
