// Builds data/xrefs.json from OpenBible.info's cross-reference list (CC-BY, https://www.openbible.info/labs/cross-references/).
// Run: node scripts/build-xrefs.mjs path/to/cross_references.txt
// Keeps the 10 best-voted links per verse. Shape: { "book.chapter.verse": "b.c.v;b.c.v-v2;..." } with 0-based book like verseKey.
import { readFileSync, writeFileSync } from 'node:fs';

const OSIS = 'Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev'.split(' ');
const key = (osis) => { const [b, c, v] = osis.split('.'); const i = OSIS.indexOf(b); if (i < 0) throw new Error(`book ${b}`); return `${i}.${c}.${v}`; };
const MIN_VOTES = 2, PER_VERSE = 10;

const from = {};
for (const line of readFileSync(process.argv[2], 'utf8').split('\n').slice(1)) {
  const [a, to, votes] = line.trim().split('\t');
  if (!to || +votes < MIN_VOTES) continue;
  const [start, end] = to.split('-');
  let target = key(start);
  // shortcut: a range that runs into the next chapter is shown from its first verse only; fine for a reference list.
  if (end) { const [s, e] = [target.split('.'), key(end).split('.')]; if (s[1] === e[1] && s[0] === e[0]) target += `-${e[2]}`; }
  (from[key(a)] ??= []).push([+votes, target]);
}
const out = {};
for (const [k, list] of Object.entries(from)) out[k] = list.sort((x, y) => y[0] - x[0]).slice(0, PER_VERSE).map((x) => x[1]).join(';');
writeFileSync(new URL('../data/xrefs.json', import.meta.url), JSON.stringify(out));
console.log(Object.keys(out).length, 'verses', Object.values(out).reduce((n, s) => n + s.split(';').length, 0), 'links');
