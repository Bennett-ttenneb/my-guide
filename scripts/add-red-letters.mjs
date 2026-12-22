// Adds Jesus's words (red letters) from eBible USFX files into data/<id>.json, only where the verse text matches apart from spacing.
// Run after build-bibles.mjs: node scripts/add-red-letters.mjs <folder of unzipped eBible _usfx downloads> data write
import fs from 'node:fs';
import path from 'node:path';
import { parseUsfx, RED_ON, RED_OFF } from '../bibleImport.js';
const [usfxDir, dataDir, write] = process.argv.slice(2);
const plain = (t) => t.replaceAll(RED_ON, '').replaceAll(RED_OFF, '');
const squash = (t) => t.replace(/\s+/g, '');
// Copies the markers of x onto t, where both have the same characters apart from spacing.
function transfer(t, x) {
  const at = []; // [non-space index, marker]
  let n = 0;
  for (const ch of x) { if (ch === RED_ON || ch === RED_OFF) at.push([n, ch]); else if (!/\s/.test(ch)) n++; }
  let out = '', k = 0, m = 0;
  const flushOff = () => { while (m < at.length && at[m][0] === k && at[m][1] === RED_OFF) out += at[m++][1]; };
  for (const ch of t) {
    if (!/\s/.test(ch)) {
      flushOff();
      while (m < at.length && at[m][0] === k) out += at[m++][1];
      k++;
    }
    out += ch;
  }
  while (m < at.length) out += at[m++][1];
  return out;
}
for (const [id, dir] of [['kjv', 'eng-kjv'], ['web', 'eng-web'], ['wmb', 'engwmb'], ['nde', 'nde']]) {
  const f = fs.readdirSync(path.join(usfxDir, dir)).find((n) => n.endsWith('usfx.xml'));
  const u = parseUsfx(fs.readFileSync(path.join(usfxDir, dir, f), 'utf8'));
  const file = path.join(dataDir, `${id}.json`);
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  let red = 0, same = 0, differ = 0, sample = [];
  data.forEach((bk, b) => bk.forEach((ch, c) => ch.forEach((t, v) => {
    const x = u[b]?.[c]?.[v];
    if (!x || !x.includes(RED_ON) && !x.includes(RED_OFF)) return;
    red++;
    if (squash(plain(x)) === squash(t)) { same++; data[b][c][v] = transfer(t, x); if (plain(data[b][c][v]) !== t) throw new Error(`changed ${id} ${b}.${c}.${v}`); } else { differ++; if (sample.length < 2) sample.push([t, plain(x)]); }
  })));
  console.log(id, 'red verses', red, 'merged', same, 'text differs', differ);
  sample.forEach(([a, z]) => console.log('   now:', a, '\n   usfx:', z));
  if (write) fs.writeFileSync(file, JSON.stringify(data));
}
