/**
 * Imports the Quran text and translations into public/data, copied verbatim.
 *
 *   node scripts/build-quran-data.mjs <dir-with-unpacked-npm-packages>
 *
 * Nothing in this script writes, corrects or generates Quran text, translation or
 * transliteration. It slices published editions by ayah and refuses to write any
 * output if a single ayah is missing or empty.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const src = process.argv[2];
if (!src) throw new Error('Pass the directory holding the unpacked source packages.');
const out = path.resolve('public/data');
const read = (p) => JSON.parse(fs.readFileSync(path.join(src, p), 'utf8'));
const must = (ok, msg) => { if (!ok) throw new Error(`Data check failed: ${msg}`); };

const mushaf = read('_quran.ws_text/package/data/hafs.json');
const sahih = read('_faha1999_al-quran-database/package/src/data/ayah-editions/en.sahih.json');
const yusufali = read('_faha1999_al-quran-database/package/src/data/ayah-editions/en.yusufali.json');
const names = read('quran-json/package/dist/quran_en.json'); // surah names only; its ayah text is not used
const translitFile = path.resolve('scripts/sources/en.transliteration.json');
const translit = fs.existsSync(translitFile) ? JSON.parse(fs.readFileSync(translitFile, 'utf8')) : null;
// Ayahs whose published transliteration disagrees with the Arabic. See check-transliteration.mjs.
const withheld = new Set(JSON.parse(fs.readFileSync(path.resolve('scripts/sources/transliteration-withheld.json'), 'utf8')));

must(mushaf.surahs.length === 114, '114 surahs');
must(mushaf.ayah_starts.length === 6236, '6236 ayahs');
must(mushaf.words.length === mushaf.mushaf.word_count, 'word count');
for (const [name, ed] of [['sahih', sahih], ['yusufali', yusufali], ...(translit ? [['translit', translit]] : [])]) {
  must(ed.length === 6236, `${name} has 6236 ayahs`);
  ed.forEach((a, i) => must(typeof a.data === 'string' && a.data.trim(), `${name} ayah #${i + 1} is empty`));
}

const locate = (starts, pos) => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (starts[m] <= pos) lo = m; else hi = m - 1; } return lo + 1; };
const marksAt = new Map();
for (const [pos, type] of mushaf.marks) (marksAt.get(pos) ?? marksAt.set(pos, []).get(pos)).push(mushaf.mark_types[type]);

/** The word exactly as printed: opening rub-el-hizb sign before it, stop and sajdah signs after it. */
const printed = (pos) => {
  const marks = marksAt.get(pos) ?? [];
  const before = marks.filter((m) => m.side === 'before').map((m) => `${m.sign} `).join('');
  const after = marks.filter((m) => m.side === 'after').map((m) => m.sign).join('');
  return before + mushaf.words[pos] + after;
};

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'surah'), { recursive: true });
const surahs = [];
const hashes = {};
for (const s of mushaf.surahs) {
  const ayahs = [];
  for (let n = 1; n <= s.ayah_count; n++) {
    const i = s.first_ayah + n - 1;
    const start = mushaf.ayah_starts[i];
    const nextSurah = mushaf.surah_starts[s.number] ?? mushaf.words.length;
    const end = n === s.ayah_count ? nextSurah : mushaf.ayah_starts[i + 1];
    must(end > start, `${s.number}:${n} has words`);
    const words = [], imlai = [];
    for (let p = start; p < end; p++) { words.push(printed(p)); imlai.push(mushaf.rasm_imlai[p]); }
    ayahs.push({
      n, w: words, i: imlai,
      e: sahih[i].data, y: yusufali[i].data, ...(translit && !withheld.has(`${s.number}:${n}`) ? { t: translit[i].data } : {}),
      p: locate(mushaf.page_starts, start), j: locate(mushaf.juz_starts, start),
      ...((marksAt.has(end - 1) && marksAt.get(end - 1).some((m) => m.kind === 'sajdah')) ? { sajdah: true } : {}),
    });
  }
  const json = JSON.stringify({ n: s.number, ayahs });
  const file = `${String(s.number).padStart(3, '0')}.json`;
  fs.writeFileSync(path.join(out, 'surah', file), json);
  hashes[file] = createHash('sha256').update(json).digest('hex');
  surahs.push({
    n: s.number, ar: s.name_ar, en: names[s.number - 1].transliteration, formal: s.name_en, meaning: names[s.number - 1].translation, type: s.revelation === 'makki' ? 'Makki' : 'Madani',
    ayahs: s.ayah_count, words: ayahs.reduce((t, a) => t + a.w.length, 0),
    juz: ayahs[0].j, page: ayahs[0].p, bismillah: s.has_basmalah && s.number !== 1, first: s.first_ayah + 1,
  });
}
must(surahs.reduce((t, s) => t + s.ayahs, 0) === 6236, 'surah totals add up to 6236');
fs.writeFileSync('src/data/surahs.json', JSON.stringify(surahs, null, 1) + '\n');
fs.writeFileSync('src/data/checksums.json', JSON.stringify(hashes, null, 1) + '\n');
fs.copyFileSync(path.join(src, '_quran.ws_text/package/data', mushaf.font.file), 'public/fonts/UthmanicHafs.ttf');
console.log(`Wrote ${surahs.length} surahs, transliteration: ${translit ? 'yes' : 'PENDING'}`);
