// Run: node bibleImport.test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { strToU8, zipSync, zlibSync } from 'fflate';
import { describe, detectFormat, fromRows, parseOsis, parseSword, parseUsfx, parseZefania, toZefania } from './bibleImport.js';

// Enough verses to pass the "is this really a Bible" check, plus John 3:16 to look up.
const filler = (fmt) => Array.from({ length: 120 }, (_, i) => fmt(1, 1 + Math.floor(i / 30), 1 + (i % 30), `In the beginning ${i}`)).join('\n');

const osis = `<osis><osisText><title>Test Version (TV)</title>
${filler((b, c, v, t) => `<verse osisID="Gen.${c}.${v}">${t}</verse>`)}
<verse osisID="John.3.16">For God so loved<note>a footnote</note> the world.</verse></osisText></osis>`;
assert.equal(detectFormat('tv.xml', osis.slice(0, 500)), 'osis');
let b = parseOsis(osis);
assert.equal(b[42][2][15], 'For God so loved the world.');
assert.equal(b[0][0][0], 'In the beginning 0');
assert.equal(b[42][2][0], ''); // missing verses are blank
assert.equal(b.length, 66);

const osisMilestone = `<osis>${filler((bb, c, v, t) => `<verse sID="Gen.${c}.${v}" osisID="Gen.${c}.${v}"/>${t}<verse eID="Gen.${c}.${v}"/>`)}
<verse sID="x" osisID="John.3.16"/>For God so loved the world.<verse eID="x"/></osis>`;
assert.equal(parseOsis(osisMilestone)[42][2][15], 'For God so loved the world.');

const usfx = `<usfx><book id="GEN">${filler((bb, c, v, t) => `<c id="${c}"/><v id="${v}"/>${t}<ve/>`)}</book>
<book id="JHN"><c id="3"/><v id="16"/>For God so loved <f>note</f>the world.<ve/></book></usfx>`;
assert.equal(detectFormat('tv.usfx.xml', usfx), 'usfx');
assert.equal(parseUsfx(usfx)[42][2][15], 'For God so loved the world.');

const zef = `<XMLBIBLE biblename="Zef"><BIBLEBOOK bnumber="1">${[1, 2, 3, 4].map((c) => `<CHAPTER cnumber="${c}">${Array.from({ length: 30 }, (_, v) => `<VERS vnumber="${v + 1}">Text ${c}:${v + 1}</VERS>`).join('')}</CHAPTER>`).join('')}</BIBLEBOOK>
<BIBLEBOOK bnumber="43"><CHAPTER cnumber="3"><VERS vnumber="16">For God so loved &amp; the world.</VERS></CHAPTER></BIBLEBOOK></XMLBIBLE>`;
assert.equal(detectFormat('z.xml', zef), 'zefania');
assert.equal(parseZefania(zef)[42][2][15], 'For God so loved & the world.');

const rows = [...Array.from({ length: 120 }, (_, i) => ({ Book: 1, Chapter: 1 + Math.floor(i / 30), Verse: 1 + (i % 30), Scripture: `Text ${i}` })),
  { Book: 43, Chapter: 3, Verse: 16, Scripture: 'For God so <FI>loved<Fi> the world.<RF>note<Rf>' }];
assert.equal(fromRows(rows)[42][2][15], 'For God so loved the world.');
assert.equal(detectFormat('KJV.bbl.mybible', ''), 'mysword');

// Section headings (MySword <TS>…<Ts>) are kept apart from the verse, survive a Zefania backup, and are split off on load.
{
  const headRows = [...rows,
    { Book: 1, Chapter: 37, Verse: 1, Scripture: '<TS>Joseph’s Dreams<Ts>Jacob lived in the land.<CM>' },
    { Book: 1, Chapter: 37, Verse: 2, Scripture: '<TS>One<Ts><TS>Two<Ts>Text<RF>note<Rf>' }];
  const hb = fromRows(headRows);
  assert.equal(hb[0][36][0], 'Joseph’s Dreams\u001eJacob lived in the land.');
  assert.equal(hb[0][36][1], 'One\nTwo\u001eText');
  assert.deepEqual(parseZefania(toZefania(hb, 'H (H)')), hb);
  const { registerBible, getBible, headingOf } = await import('./bible.js');
  registerBible('imp-test', hb);
  assert.equal(getBible('imp-test')[0][36][0], 'Jacob lived in the land.');
  assert.equal(headingOf('imp-test', 0, 36, 0), 'Joseph’s Dreams');
  assert.equal(headingOf('imp-test', 0, 36, 1), 'One\nTwo');
  assert.equal(headingOf('imp-test', 0, 36, 2), undefined);
  console.log('headings ok');
}

// Words of Jesus: kept as red runs, survive a Zefania backup, and are split off (with offsets) on load.
{
  const { registerBible, getBible, redOf, splitVerse } = await import('./bible.js');
  const redRows = [...rows,
    { Book: 43, Chapter: 3, Verse: 3, Scripture: 'Jesus answered, <FR>“Truly I tell you.”<Fr> Then he left.' }];
  const rb = fromRows(redRows);
  assert.deepEqual(parseZefania(toZefania(rb, 'R (R)')), rb);
  registerBible('imp-red', rb);
  const text = getBible('imp-red')[42][2][2];
  assert.equal(text, 'Jesus answered, “Truly I tell you.” Then he left.');
  const [[a, z]] = redOf('imp-red', 42, 2, 2);
  assert.equal(text.slice(a, z), '“Truly I tell you.”');
  // USFX <wj> left open at the end of a verse carries on into the next one.
  const usfx = `<usfx><book id="GEN">${Array.from({ length: 120 }, (_, i) => `<c id="${1 + Math.floor(i / 30)}"/><v id="${1 + (i % 30)}"/>x ${i}<ve/>`).join('')}</book>
<book id="JHN"><c id="1"/><v id="1"/>He said, <wj>“Come<v id="2"/>and see.”</wj> So they came.<ve/></book></usfx>`;
  registerBible('imp-wj', parseUsfx(usfx));
  const j = getBible('imp-wj')[42][0];
  assert.equal(j[0].slice(...redOf('imp-wj', 42, 0, 0)[0]), '“Come');
  assert.equal(j[1].slice(...redOf('imp-wj', 42, 0, 1)[0]), 'and see.”');
  assert.equal(splitVerse('plain').red, undefined);
  console.log('red letters ok');
}
assert.equal(detectFormat('kjv.bblx', ''), 'esword');
assert.equal(detectFormat('readme.txt', 'hello'), null);

// A backup written by toZefania imports back to the same text and name.
const zb = parseZefania(zef);
const backup = toZefania(zb, 'My "Test" & Co (MTC)');
assert.equal(detectFormat('MTC.xml', backup.slice(0, 4000)), 'zefania');
assert.deepEqual(parseZefania(backup), zb);
assert.deepEqual(describe('MTC.xml', backup), { name: 'My "Test" & Co (MTC)', short: 'MTC' });
// SWORD zText: a New Testament-only module, every verse "b.c.v", in one compressed block.
const kjvCounts = JSON.parse(readFileSync(new URL('./data/kjv.json', import.meta.url))).map((bk) => bk.map((ch) => ch.length));
{
  const slots = ['', ''];
  for (let bk = 39; bk < 66; bk++) {
    slots.push('<div type="book"/>');
    kjvCounts[bk].forEach((n, c) => {
      slots.push('<chapter/>');
      for (let v = 1; v <= n; v++) slots.push(bk === 42 && c === 2 && v === 16 ? '<title>Rudo</title>For God <transChange>so</transChange> loved<note>n</note> the world.' : `${bk}.${c + 1}.${v}`);
    });
  }
  const parts = slots.map((t) => strToU8(t));
  const bzv = new Uint8Array(parts.length * 10), dv = new DataView(bzv.buffer);
  let off = 0;
  parts.forEach((p, i) => { dv.setUint32(i * 10 + 4, off, true); dv.setUint16(i * 10 + 8, p.length, true); off += p.length; });
  const block = new Uint8Array(off);
  parts.reduce((o, p) => (block.set(p, o), o + p.length), 0);
  const bzz = zlibSync(block), bzs = new Uint8Array(12), sv = new DataView(bzs.buffer);
  sv.setUint32(4, bzz.length, true); sv.setUint32(8, block.length, true);
  const dir = 'modules/texts/ztext/tst/';
  const conf = '[TestSn]\nDescription=Test Shona\nDataPath=./modules/texts/ztext/tst/\nModDrv=zText\nEncoding=UTF-8\nCompressType=ZIP\nVersification=KJV\n';
  const zip = zipSync({ 'mods.d/tst.conf': strToU8(conf), [dir + 'nt.bzs']: bzs, [dir + 'nt.bzv']: bzv, [dir + 'nt.bzz']: bzz });
  const sw = parseSword(zip, kjvCounts);
  assert.equal(sw.books[42][2][15], 'For God so loved the world.');
  assert.equal(sw.books[39][0][0], '39.1.1');
  assert.equal(sw.books[65][21][20], '65.22.21');
  assert.equal(sw.books[0][0][0] ?? '', '');
  assert.deepEqual([sw.name, sw.short], ['Test Shona', 'TESTSN']);
  assert.throws(() => parseSword(zipSync({ 'mods.d/x.conf': strToU8(conf.replace('KJV', 'NRSV')) }), kjvCounts), /NRSV/);
  assert.throws(() => parseSword(zipSync({ 'a.txt': strToU8('x') }), kjvCounts), /not a SWORD module/);
}
assert.throws(() => parseZefania('<XMLBIBLE></XMLBIBLE>'), /No Bible text/);
assert.deepEqual(describe('tv.xml', osis), { name: 'Test Version (TV)', short: 'TV' });
assert.equal(describe('Reina_Valera.bbl.mybible').name, 'Reina Valera');

console.log('import ok');

// PDF text: a heading and contents page to skip, running headers, a drop-capital chapter number printed
// away from its text, "Chapter N" headings and a "c:v" layout, scored against the WEB it was made from.
{
  const { parsePdfText } = await import('./bibleImport.js');
  const fs = await import('node:fs');
  const web = JSON.parse(fs.readFileSync(new URL('./data/web.json', import.meta.url), 'utf8'));
  const gen = web[0].slice(0, 6);
  const page = (s) => `HOLY BIBLE\n${s}\n\f`;
  const dropCap = 'THE HOLY BIBLE\nContents\nGenesis 3\nExodus 40\n\f' + page('GENESIS') + gen.map((ch, c) =>
    page(`${c + 2}\n${ch[0]}\n${ch.slice(1).map((t, v) => `${v + 2} ${t}`).join(' ')}`)).join('');
  const headed = page('Genesis') + gen.map((ch, c) => page(`Chapter ${c + 1}\n${ch.map((t, v) => `${v + 1} ${t}`).join(' ')}\nGENESIS ${c + 1}:9`)).join('');
  const refs = gen.map((ch, c) => page(ch.map((t, v) => `${c + 1}:${v + 1} ${t}`).join('\n'))).join('');
  for (const [name, text] of [['drop capitals', dropCap], ['chapter headings', headed], ['c:v lines', refs]]) {
    const books = parsePdfText(text, web);
    gen.forEach((ch, c) => ch.forEach((t, v) => assert.equal(books[0][c][v], t, `${name}: Genesis ${c + 1}:${v + 1}`)));
  }
  assert.throws(() => parsePdfText('Just a scanned picture\f', web), /No verse numbers/);
  console.log('pdf ok');
}
