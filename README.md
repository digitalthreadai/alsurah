# Al Surah

A free Quran memorization app for children, families and weekend Quran schools.
It runs in the browser and installs on phones, tablets and Chromebooks.

## What it does

**Children**
- A short lesson for each new ayah: listen, repeat, hide, recite.
- A daily plan that brings back older surahs before they fade, and eases off after a hard week.
- A recitation coach that listens on the device and suggests how it went. The child, parent or teacher decides.
- Three practice games.
- A progress page set in one of three places, chosen by each child: a **dome** of 114 windows, a **courtyard** of
  114 glass lamps, or a **library** of 114 hand-bound books. Each surah lights up, or is bound in leather, as it is learned.

**Teachers**
- Attendance, lessons heard, mistakes and notes for each student.
- Homework as a QR code, link or printed sheet. Families scan it and it appears in the child's day.
- Printed reports, certificates and a spreadsheet export.

There are no accounts, ads or tracking. Everything stays on the device, so **save a backup from Settings**
before changing devices or clearing the browser.

## Quran text and sources

Nothing in the Quran text, translations or reading help is written or altered by us or by AI.

| Part | Source |
| --- | --- |
| Arabic | King Fahd Glorious Quran Printing Complex, Uthmanic Hafs, from [`@quran.ws/text`](https://www.npmjs.com/package/@quran.ws/text) (CC BY 4.0) |
| Arabic font | The Complex's own Uthmanic Hafs font, unmodified |
| English | Saheeh International and Abdullah Yusuf Ali, from [`@faha1999/al-quran-database`](https://www.npmjs.com/package/@faha1999/al-quran-database) |
| Reading help | A published English-letter guide, from [alquran.cloud](https://alquran.cloud/api) (`en.transliteration`) |
| Word timing | [Quran.com](https://quran.com), for Mishary Alafasy |
| Recitation | Streamed from Quran.com and EveryAyah.com |
| Recitation coach | [Tilawa](https://github.com/yazinsai/tilawa) (MIT). Its reference text comes from [Tanzil](https://tanzil.net) (CC BY 3.0) |

**Reading help is checked against the Arabic.** `scripts/check-transliteration.mjs` compares the two sound by sound. 5,529 of the
6,236 ayahs match. The other 707 have a typing error, a missing word, or something the check cannot confirm, so the app leaves the
reading help out for those ayahs instead of guessing. They are listed in `scripts/sources/transliteration-withheld.json` for a
teacher to review.

`src/data/checksums.json` holds a SHA-256 for every surah file, and the tests fail if any of them changes.

**The app must stay free.** The Arabic font may be used and shared, but not modified or sold.

The coach was trained mostly on adult voices. It can mishear children and does not judge tajweed.

## Development

Needs Node 22.

```bash
npm install
```

```bash
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run build` | Type check and production build into `dist` |
| `npm test` | Data, planner, link and game tests |
| `npm run e2e` | Browser tests against the build. Run `npm run build` first |
| `node scripts/build-quran-data.mjs <dir>` | Rebuild the Quran data from the published packages, unpacked in `<dir>` |
| `node scripts/check-transliteration.mjs` | Compare the reading help with the Arabic and list what is left out |
| `node scripts/build-word-timing.mjs <dir> alafasy` | Rebuild the word timing. Run it after the Quran data, which clears it |
| `scripts/scenes/render.sh` | Render the three places again in Blender. Takes about an hour |
| `node scripts/make-icons.mjs` | Redraw the app icons from `public/icon.svg` |

## Publishing

Pushing to `main` tests the app and publishes it to GitHub Pages. This needs one setting, once:
**Settings → Pages → Build and deployment → Source → GitHub Actions**.

Children who used the first version keep their memorized surahs, as long as the address stays the same.
