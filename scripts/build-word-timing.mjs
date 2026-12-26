/**
 * Word timings for one reciter, from Quran.com's recitation segments, kept only where they line up
 * with the bundled words one to one. Other ayahs highlight as a whole instead of a wrong word.
 *
 *   node scripts/build-word-timing.mjs <folder of by_chapter/N?fields=segments JSON, named N.json> <reciter id>
 */
import fs from 'node:fs';
import path from 'node:path';
const [dir, reciter] = process.argv.slice(2), out = `public/data/timing/${reciter}`, pad = (n) => String(n).padStart(3, '0');
fs.mkdirSync(out, { recursive: true });
let kept = 0, left = [];
for (let n = 1; n <= 114; n++) {
  const { ayahs } = JSON.parse(fs.readFileSync(`public/data/surah/${pad(n)}.json`, 'utf8')), files = new Map(JSON.parse(fs.readFileSync(path.join(dir, `${n}.json`), 'utf8')).audio_files.map((f) => [f.verse_key, f.segments ?? []])), t = {};
  for (const a of ayahs) {
    const s = files.get(`${n}:${a.n}`) ?? [];
    const fits = s.length === a.w.length && s.every((x, i) => x[0] === i && x.length === 4 && x[3] > x[2] && (!i || x[2] >= s[i - 1][2]));
    if (fits) { t[a.n] = s.map((x) => [x[2], x[3]]); kept++; } else left.push(`${n}:${a.n}`);
  }
  fs.writeFileSync(`${out}/${pad(n)}.json`, JSON.stringify(t));
}
console.log(`${kept} ayahs timed by word, ${left.length} highlighted whole: ${left.join(' ')}`);
