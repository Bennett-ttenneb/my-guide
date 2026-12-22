// Embedded Bibles (from eBible.org, built by scripts/build-bibles.mjs).
// Shape: bible[book][chapter - 1][verse - 1] = text, '' where a translation has no such verse,
// [] for a chapter it does not have (e.g. the Old Testament of a New Testament-only translation).
// Order: English first, then other languages alphabetically by language name.
import { HEAD, RED_OFF, RED_ON } from './bibleImport.js';

const PD = 'Public domain';
export const TRANSLATIONS = [
  { id: 'web', short: 'WEB', name: 'World English Bible', lang: 'en', copyright: PD },
  { id: 'kjv', short: 'KJV', name: 'King James Version', lang: 'en', copyright: PD },
  { id: 'asv', short: 'ASV', name: 'American Standard Version', lang: 'en', copyright: PD },
  { id: 'bbe', short: 'BBE', name: 'Bible in Basic English', lang: 'en', copyright: PD },
  { id: 'ylt', short: 'YLT', name: 'Young’s Literal Translation', lang: 'en', copyright: PD },
  { id: 'dby', short: 'DBY', name: 'Darby Translation', lang: 'en', copyright: PD },
  { id: 'bsb', short: 'BSB', name: 'Berean Standard Bible', lang: 'en', copyright: PD },
  { id: 'rv', short: 'RV', name: 'Revised Version (1885)', lang: 'en', copyright: PD },
  { id: 'wbs', short: 'WBS', name: 'Webster Bible (1833)', lang: 'en', copyright: PD },
  { id: 'wmb', short: 'WMB', name: 'World Messianic Bible', lang: 'en', copyright: PD },
  { id: 'gnv', short: 'GNV', name: 'Geneva Bible (1599)', lang: 'en', copyright: PD },
  // Psalms use the Vulgate numbering (Psalm 22 here is "The Lord ruleth me").
  { id: 'dra', short: 'DRA', name: 'Douay-Rheims (1899)', lang: 'en', copyright: PD },
  { id: 'nde', short: 'NDE', name: 'isiNdebele (Zimbabwe) – IBhayibhili Elingcwele LesiNdebele Elifinyelelekayo', lang: 'nd', copyright: 'CC BY-SA 4.0, © 2003, 2006, 2022 Biblica, Inc.' },
  { id: 'tsn', short: 'TSN', name: 'Setswana – Lefoko: La Botshelo Kgolagano e Ntsha (New Testament)', lang: 'tn', copyright: 'CC BY-SA 4.0, © 1993 Biblica, Inc.' },
];

// Literal paths so Metro bundles them; each file is only parsed the first time it is opened.
const LOAD = {
  web: () => require('./data/web.json'),
  kjv: () => require('./data/kjv.json'),
  asv: () => require('./data/asv.json'),
  bbe: () => require('./data/bbe.json'),
  ylt: () => require('./data/ylt.json'),
  dby: () => require('./data/dby.json'),
  bsb: () => require('./data/bsb.json'),
  rv: () => require('./data/rv.json'),
  wbs: () => require('./data/wbs.json'),
  wmb: () => require('./data/wmb.json'),
  gnv: () => require('./data/gnv.json'),
  dra: () => require('./data/dra.json'),
  nde: () => require('./data/nde.json'),
  tsn: () => require('./data/tsn.json'),
};

// Versions the user imported (see bibleStore.js), held in memory once loaded.
const imported = {};
// Built-in versions, prepared the first time they are opened.
const builtIn = {};
// Per version, by "book.chapterIndex.verseIndex" (all 0-based): section headings, and the [start, end) runs of
// Jesus's words. Stored text carries them as markers (see bibleImport.js); they are taken out here, so copies,
// pictures, search and read-aloud only ever see plain text.
const headings = {};
const reds = {};

// Splits one verse's markers off. `inRed`: a run of red carried over from the previous verse.
export function splitVerse(t, inRed = false) {
  const i = t ? t.indexOf(HEAD) : -1;
  const head = i < 0 ? undefined : t.slice(0, i);
  const raw = i < 0 ? t ?? '' : t.slice(i + 1);
  if (!raw.includes(RED_ON) && !raw.includes(RED_OFF) && !inRed) return { head, text: raw, red: undefined, inRed };
  let text = '';
  const red = [];
  let from = inRed ? 0 : -1;
  for (const ch of raw) {
    if (ch === RED_ON) { if (from < 0) from = text.length; } else if (ch === RED_OFF) { if (from < 0) from = 0; red.push([from, text.length]); from = -1; } else text += ch;
  }
  if (from >= 0) red.push([from, text.length]); // still open at the end of the verse
  return { head, text, red: red.filter(([a, b]) => b > a), inRed: from >= 0 };
}

function prepare(id, books) {
  const heads = {};
  const red = {};
  const out = books.map((chapters, b) => chapters.map((verses, c) => {
    let carry = false;
    return verses.map((t, v) => {
      const r = splitVerse(t, carry);
      carry = r.inRed;
      if (r.head) heads[`${b}.${c}.${v}`] = r.head;
      if (r.red?.length) red[`${b}.${c}.${v}`] = r.red;
      return r.text;
    });
  }));
  headings[id] = heads;
  reds[id] = red;
  return out;
}

export const registerBible = (id, books) => { imported[id] = prepare(id, books); };
export const unregisterBible = (id) => { delete imported[id]; delete headings[id]; delete reds[id]; };
// The heading(s) shown above a verse, one per line, or undefined.
export const headingOf = (id, book, chapterIndex, verseIndex) => headings[id]?.[`${book}.${chapterIndex}.${verseIndex}`];
// Runs of Jesus's words in a verse as [start, end) character offsets, or undefined.
export const redOf = (id, book, chapterIndex, verseIndex) => reds[id]?.[`${book}.${chapterIndex}.${verseIndex}`];

export const getBible = (id) => imported[id] ?? (builtIn[id] ??= prepare(id, (LOAD[id] ?? LOAD.web)()));
