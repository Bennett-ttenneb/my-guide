// Turns Bible files made for other apps into this app's shape: books[66][chapter - 1][verse - 1] = text.
// Supported: OSIS XML, USFX XML, Zefania XML, MySword (.bbl.mybible), e-Sword (.bblx) and SWORD (.zip) modules.
// Only the 66 Protestant-canon books are kept, matching the built-in Bibles.
import { strFromU8, unzipSync, unzlibSync } from 'fflate';
import { BOOKS } from './plan.js';

// Book ids used by OSIS (Gen, Exod…) and USFX/USFM (GEN, EXO…), in canonical order.
const OSIS = 'Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev'.split(' ');
const USFM = 'GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV'.split(' ');

const empty = () => BOOKS.map(() => []);
const decode = (t) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&');
// Section headings travel with their verse as "Heading\u001eVerse text" (two headings: "One\nTwo\u001e…").
// bible.js splits them off, so only the reader shows them.
export const HEAD = '\u001e';
// Words of Jesus are wrapped in RED_ON … RED_OFF; bible.js turns them into spans the reader shows in red.
export const RED_ON = '\u0002';
export const RED_OFF = '\u0003';
const withHeads = (heads, body) => (heads.length ? `${heads.join('\n')}${HEAD}${body}` : body);
// Removes notes and cross-references entirely, then any remaining markup.
const strip = (t) => decode(t
  .replace(/<(note|f|x|rdg|fig)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
  .replace(/<RF\b[^>]*>[\s\S]*?<Rf>/gi, '') // MySword footnotes
  // Words of Jesus: USFX/OSIS <wj>, MySword <FR>…<Fr>, OSIS <q who="Jesus">, Zefania red <STYLE>.
  .replace(/<q\b[^>]*\bwho="Jesus"[^>]*>([\s\S]*?)<\/q>/gi, `${RED_ON}$1${RED_OFF}`)
  .replace(/<STYLE\b[^>]*color:\s*(?:#ff0000|red)\b[^>]*>([\s\S]*?)<\/STYLE>/gi, `${RED_ON}$1${RED_OFF}`)
  .replace(/<wj\b[^>]*>|<FR>/g, RED_ON)
  .replace(/<\/wj>|<Fr>/g, RED_OFF)
  .replace(/<[^>]+>/g, ' ')
  .replace(/\\[a-z]+\d* ?|[{}]/gi, '') // e-Sword RTF codes
  .replace(/\u0002 /g, ' \u0002').replace(/ \u0003/g, '\u0003 ') // keep spaces outside the red, so trimming works
  .replace(/\s+/g, ' ')).trim();
const clean = (t) => {
  const heads = [];
  // MySword headings: <TS>Joseph’s Dreams<Ts> (closed by <Ts>, same letters, other case).
  // shortcut: mid-verse headings are shown above the whole verse; split the verse if readers notice.
  const body = strip(t.replace(/<TS>([\s\S]*?)<Ts>/g, (_, h) => { const x = strip(h); if (x) heads.push(x); return ' '; }));
  return withHeads(heads, body);
};

function put(books, b, c, v, text) {
  if (b < 0 || b >= BOOKS.length || c < 1 || c > BOOKS[b][1] || v < 1) return;
  const ch = (books[b][c - 1] ??= []);
  ch[v - 1] = ch[v - 1] ? `${ch[v - 1]} ${text}` : text;
}

// Fills gaps so every chapter is an array and every missing verse is ''.
function finish(books) {
  for (let b = 0; b < books.length; b++) {
    for (let c = 0; c < BOOKS[b][1]; c++) {
      const ch = (books[b][c] ??= []);
      for (let v = 0; v < ch.length; v++) ch[v] ??= '';
    }
  }
  const verses = books.flat(2).filter(Boolean).length;
  if (verses < 100) throw new Error('No Bible text was found in this file');
  return books;
}

// OSIS: <verse osisID="John.3.16">…</verse>, or milestones <verse sID="…"/> … <verse eID="…"/>.
export function parseOsis(xml) {
  const books = empty();
  const contained = /<verse\b[^>]*\bosisID="([^"]+)"[^>]*(?<!\/)>([\s\S]*?)<\/verse>/g;
  let found = false;
  for (const m of xml.matchAll(contained)) { found = true; osisPut(books, m[1], m[2]); }
  if (!found) {
    const milestone = /<verse\b[^>]*\bsID="([^"]+)"[^>]*\/>([\s\S]*?)<verse\b[^>]*\beID="\1"[^>]*\/>/g;
    for (const m of xml.matchAll(milestone)) {
      const id = (m[0].match(/osisID="([^"]+)"/) ?? [, m[1]])[1];
      osisPut(books, id, m[2]);
    }
  }
  return finish(books);
}
function osisPut(books, id, text) {
  const [book, c, v] = id.split(/\s/)[0].split('.');
  put(books, OSIS.indexOf(book), Number(c), Number(v), clean(text));
}

// USFX: <book id="GEN"> … <c id="1"/> … <v id="1"/>text<ve/>.
export function parseUsfx(xml) {
  const books = empty();
  let b = -1;
  let c = 0;
  const token = /<book\b[^>]*\bid="([^"]+)"|<c\b[^>]*\bid="(\d+)"|<v\b[^>]*\bid="(\d+)"[^>]*\/>([\s\S]*?)(?=<ve\s*\/>|<v\b|<c\b|<\/book>)/g;
  for (const m of xml.matchAll(token)) {
    if (m[1]) { b = USFM.indexOf(m[1].toUpperCase()); c = 0; } else if (m[2]) c = Number(m[2]);
    else if (m[3]) put(books, b, c, Number(m[3]), clean(m[4]));
  }
  return finish(books);
}

// Zefania: <BIBLEBOOK bnumber="43"><CHAPTER cnumber="3"><VERS vnumber="16">…</VERS>.
export function parseZefania(xml) {
  const books = empty();
  for (const bm of xml.matchAll(/<BIBLEBOOK\b[^>]*\bbnumber="(\d+)"[^>]*>([\s\S]*?)<\/BIBLEBOOK>/gi)) {
    const b = Number(bm[1]) - 1;
    for (const cm of bm[2].matchAll(/<CHAPTER\b[^>]*\bcnumber="(\d+)"[^>]*>([\s\S]*?)<\/CHAPTER>/gi)) {
      let heads = []; // <CAPTION>s seen since the last verse
      for (const m of cm[2].matchAll(/<CAPTION\b[^>]*>([\s\S]*?)<\/CAPTION>|<VERS\b[^>]*\bvnumber="(\d+)"[^>]*>([\s\S]*?)<\/VERS>/gi)) {
        if (m[2] === undefined) { const h = strip(m[1]); if (h) heads.push(h); continue; }
        put(books, b, Number(cm[1]), Number(m[2]), withHeads(heads, clean(m[3])));
        heads = [];
      }
    }
  }
  return finish(books);
}

// The reverse of parseZefania: an imported version written out as a file Lamp (and other Bible apps) can import again.
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function toZefania(books, name) {
  const out = [`<?xml version="1.0" encoding="utf-8"?>\n<XMLBIBLE biblename="${esc(name).replace(/"/g, '&quot;')}">\n<INFORMATION><title>${esc(name)}</title></INFORMATION>`];
  books.forEach((chapters, b) => {
    if (!chapters?.some((c) => c?.some(Boolean))) return;
    out.push(`<BIBLEBOOK bnumber="${b + 1}">`);
    chapters.forEach((verses, c) => {
      if (!verses?.some(Boolean)) return;
      out.push(`<CHAPTER cnumber="${c + 1}">` + verses.map((t, v) => {
        if (!t) return '';
        const i = t.indexOf(HEAD);
        const caps = i < 0 ? '' : t.slice(0, i).split('\n').map((h) => `<CAPTION vref="${v + 1}">${esc(h)}</CAPTION>`).join('');
        const body = esc(i < 0 ? t : t.slice(i + 1)).replaceAll(RED_ON, '<STYLE css="color:#ff0000">').replaceAll(RED_OFF, '</STYLE>');
        return `${caps}<VERS vnumber="${v + 1}">${body}</VERS>`;
      }).join('') + '</CHAPTER>');
    });
    out.push('</BIBLEBOOK>');
  });
  out.push('</XMLBIBLE>\n');
  return out.join('\n');
}

// SWORD module, as distributed: a .zip with mods.d/<name>.conf and modules/texts/{ztext,rawtext}/<name>/.
// Index files hold one entry per slot in KJV order: per testament two headers, then per book a book header,
// per chapter a chapter header, then the verses. kjvCounts[book][chapter - 1] = verses in that chapter.
export function parseSword(zipBytes, kjvCounts) {
  const files = unzipSync(zipBytes);
  const confName = Object.keys(files).find((f) => /^mods\.d\/[^/]+\.conf$/i.test(f));
  if (!confName) throw new Error('This zip is not a SWORD module (no mods.d/*.conf inside).');
  const conf = strFromU8(files[confName]);
  const get = (k) => (conf.match(new RegExp(`^${k}\\s*=\\s*(.*)$`, 'mi')) ?? [])[1]?.trim() ?? '';
  const driver = get('ModDrv').toLowerCase();
  if (driver !== 'ztext' && driver !== 'rawtext') throw new Error(`This SWORD module is not a Bible (${get('ModDrv') || 'unknown type'}).`);
  if ((get('Versification') || 'KJV').toUpperCase() !== 'KJV') throw new Error(`This SWORD module uses ${get('Versification')} verse numbering; only KJV numbering is supported.`);
  const zip = driver === 'ztext' && (get('CompressType') || 'ZIP').toUpperCase();
  if (zip && zip !== 'ZIP') throw new Error(`This SWORD module is compressed with ${zip}, which the app cannot open.`);
  const path = get('DataPath').replace(/^\.?\//, '').replace(/\/?$/, '/');
  const utf8 = /utf-?8/i.test(get('Encoding'));
  const text = (bytes) => (utf8 ? strFromU8(bytes) : String.fromCharCode(...bytes));
  const u32 = (a, i) => (a[i] | (a[i + 1] << 8) | (a[i + 2] << 16) | (a[i + 3] << 24)) >>> 0;
  const books = empty();
  for (const [t, first, last] of [['ot', 0, 39], ['nt', 39, 66]]) {
    let read;
    if (zip) {
      const [bzs, bzv, bzz] = ['bzs', 'bzv', 'bzz'].map((e) => files[`${path}${t}.${e}`]);
      if (!bzv) continue; // testament not in this module
      const blocks = {};
      read = (i) => {
        if (i * 10 + 10 > bzv.length) return '';
        const blk = u32(bzv, i * 10), off = u32(bzv, i * 10 + 4), len = bzv[i * 10 + 8] | (bzv[i * 10 + 9] << 8);
        if (!len) return '';
        blocks[blk] ??= unzlibSync(bzz.subarray(u32(bzs, blk * 12), u32(bzs, blk * 12) + u32(bzs, blk * 12 + 4)));
        return text(blocks[blk].subarray(off, off + len));
      };
    } else {
      const [vss, data] = [files[`${path}${t}.vss`], files[`${path}${t}`]];
      if (!vss) continue;
      read = (i) => {
        if (i * 6 + 6 > vss.length) return '';
        const off = u32(vss, i * 6), len = vss[i * 6 + 4] | (vss[i * 6 + 5] << 8);
        return len ? text(data.subarray(off, off + len)) : '';
      };
    }
    let i = 2;
    for (let b = first; b < last; b++) {
      i++;
      kjvCounts[b].forEach((n, c) => {
        i++;
        for (let v = 1; v <= n; v++, i++) {
          const raw = read(i).replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, ''); // section headings
          if (raw) put(books, b, c + 1, v, clean(raw).replace(/\s+([.,;:!?])/g, '$1')); // markup left gaps before punctuation
        }
      });
    }
  }
  const name = get('Description') || confName.slice(7, -5);
  const id = (conf.match(/^\[([^\]]+)\]/m) ?? [])[1] ?? '';
  return { books: finish(books), name, short: id.slice(0, 6).toUpperCase() || describe(name).short };
}

// Rows of { Book, Chapter, Verse, Scripture } from MySword/e-Sword (book numbers 1–66).
export function fromRows(rows) {
  const books = empty();
  for (const r of rows) put(books, Number(r.Book) - 1, Number(r.Chapter), Number(r.Verse), clean(String(r.Scripture ?? '')));
  return finish(books);
}

export function detectFormat(name, head) {
  if (/\.bbl\.mybible$|\.mybible$/i.test(name)) return 'mysword';
  if (/\.bblx$/i.test(name)) return 'esword';
  if (/<XMLBIBLE\b|<BIBLEBOOK\b/i.test(head)) return 'zefania';
  if (/<osis\b|osisID=/i.test(head)) return 'osis';
  if (/<usfx\b|<book\s+id=/i.test(head)) return 'usfx';
  return null;
}

export const parseXml = (format, xml) => ({ osis: parseOsis, usfx: parseUsfx, zefania: parseZefania }[format](xml));

// A short name and title for the version, from the file's own metadata when it has any.
export function describe(name, text = '') {
  const title = decode((text.match(/<title\b[^>]*>([^<]{2,80})<\/title>/i) ?? text.match(/<description\b[^>]*>([^<]{2,80})</i) ?? [])[1] ?? '')
    || name.replace(/\.(xml|bblx|bbl\.mybible|mybible|osis|usfx)$/i, '').replace(/[_-]+/g, ' ');
  const short = (title.match(/\b[A-Z]{2,6}\b/) ?? [])[0] ?? title.split(/\s+/).map((w) => w[0]).join('').slice(0, 5).toUpperCase();
  return { name: title.trim(), short };
}

// PDF: plain text pulled from the pages (see pdfText.js), lines split by \n and pages by \f.
// Nothing in a PDF marks a verse, so this walks the text expecting the next verse number (v + 1), the next
// chapter (c + 1, or the next book after a book's last chapter) and uses standard verse counts
// (counts[book][chapter - 1], e.g. the WEB) to settle ties. Chapter numbers set apart from the text
// (drop capitals) are often lost, so verse numbers starting again at 2 also mean a new chapter.
const PREFIX = { 1: '(?:1|i|first)', 2: '(?:2|ii|second)', 3: '(?:3|iii|third)' };
const ALIAS = { Psalms: 'psalms?', 'Song of Solomon': 'song of (?:solomon|songs)|canticles', Revelation: 'revelation|apocalypse' };
const BOOK_RE = BOOKS.map(([name]) => {
  const m = name.match(/^(\d) (.+)$/);
  return new RegExp(m ? `^(?:the )?.{0,40}\\b${PREFIX[m[1]]}\\b.{0,30}\\b${m[2].toLowerCase()}\\b` : `\\b(?:${ALIAS[name] ?? name.toLowerCase()})\\b`);
});
const normLine = (l) => l.toLowerCase().replace(/[^a-z0-9: ]+/g, ' ').replace(/\s+/g, ' ').trim();
const isBookLine = (line, b) => !!line && b >= 0 && b < BOOKS.length && line.split(' ').length <= 12 && BOOK_RE[b].test(line);
// Only a book's name and numbers, e.g. "GENESIS 3:5" or "Psalm 23".
const isRunningHead = (line, k) => isBookLine(line, k) && line.replace(BOOK_RE[k], ' ').replace(/[\d: -]+/g, ' ').trim().split(' ').filter(Boolean).length <= 1;
const isHeader = (line) => /^[a-z ]*( \d+(:\d+)?([ -]+\d+(:\d+)?)*)?$/.test(line) && line.split(' ').filter((w) => /^[a-z]/.test(w)).length <= 7;

// Lines at the top or bottom of most pages are running headers and footers.
function stripPageEdges(text) {
  const pages = text.split('\f');
  const key = (l) => normLine(l).replace(/\d+/g, '#');
  const edges = (p) => { const ls = p.split('\n').filter((l) => l.trim()); return [...ls.slice(0, 2), ...ls.slice(-2)]; };
  const seen = new Map();
  for (const p of pages) for (const k of new Set(edges(p).map(key))) seen.set(k, (seen.get(k) ?? 0) + 1);
  const drop = new Set([...seen].filter(([k, n]) => k && !/^(chapter|psalm)/.test(k) && pages.length >= 5 && n >= pages.length * 0.3).map(([k]) => k));
  return pages.map((p) => p.split('\n').filter((l) => !drop.has(key(l))).join('\n')).join('\n');
}

function tokenize(text) {
  const tokens = [];
  // A word broken over two lines keeps its hyphen if it is spelled with one elsewhere.
  const plain = stripPageEdges(text);
  const seen = new Set(plain.toLowerCase().match(/[a-z]+-[a-z]+/g));
  const joined = plain.replace(/([A-Za-z]+)-\s*\n\s*([A-Za-z]+)/g, (_, a, z) => (seen.has(`${a}-${z}`.toLowerCase()) ? `${a}-${z}` : a + z));
  for (const raw of joined.split('\n')) {
    const line = normLine(raw);
    if (!line) continue;
    const words = raw.trim().split(/\s+/).flatMap((w) => {
      const g = w.match(/^(\d{1,3}(?::\d{1,3})?)([^\d:,.].*)$/); // "2And" → "2", "And"
      return g ? [g[1], g[2]] : [w];
    });
    // Headings are in capitals or title case; a line of running text never is.
    const titled = (raw.match(/,/g) ?? []).length <= 1 && words.every((w) => !/^[a-z]/.test(w) || /^(the|of|and|to|a|an|in|by|unto|for|called|according)\W*$/.test(w));
    tokens.push({ line: titled ? line : '', text: line, words: words.length });
    words.forEach((w, i) => {
      const m = w.match(/^(\d{1,3})(?::(\d{1,3}))?$/);
      const prev = (i ? words[i - 1] : '').toLowerCase();
      if (m) tokens.push({ n: +m[1], v: m[2] ? +m[2] : undefined, alone: words.length === 1, keyword: /^(chapter|psalm|psalms)$/.test(prev) });
      else tokens.push({ w });
    });
  }
  return tokens;
}

export function parsePdfText(text, counts) {
  const tokens = tokenize(text);
  const books = empty();
  const last = (b) => BOOKS[b][1];
  const expected = (b, c) => counts?.[b]?.[c - 1]?.length ?? 0;
  const numAt = (t) => t.v ?? t.n;
  const nextNum = (i) => { for (let j = i + 1; j < tokens.length; j++) if (tokens[j].n !== undefined && !tokens[j].alone) return tokens[j]; return null; };
  // Whether verse number n comes within the next few numbers (stray chapter numbers can sit in between).
  const soon = (i, n) => { for (let j = i + 1, seen = 0; j < tokens.length && seen < 3; j++) if (tokens[j].n !== undefined && !tokens[j].alone) { if (numAt(tokens[j]) === n) return true; seen++; } return false; };
  // Verse numbers 2, 3 and 4 in order, each after a few words of text.
  const runFrom = (i) => {
    let want = 3, words = 0;
    for (let j = i + 1; j < tokens.length && want <= 4; j++) {
      const t = tokens[j];
      if (t.w !== undefined) words++;
      else if (t.n !== undefined && !t.alone) { if (numAt(t) !== want || words < 3) return false; want++; words = 0; }
    }
    return want > 4;
  };

  // Start: the first verse 2 that begins such a run (skips title pages and contents lists), backed up to verse 1.
  let j = tokens.findIndex((t, i) => t.n !== undefined && !t.alone && numAt(t) === 2 && runFrom(i));
  if (j < 0) throw new Error('No verse numbers were found in this PDF. It may be a scanned image, which has no text to read.');
  let start = j - 1;
  while (start > 0 && tokens[start].n === undefined && !(tokens[start].line && BOOKS.some((_, k) => isBookLine(tokens[start].line, k)))) start--;
  let b = 0;
  for (let k = start; k >= 0 && k > start - 400; k--) {
    const found = tokens[k].line ? BOOKS.findIndex((_, x) => isBookLine(tokens[k].line, x)) : -1;
    if (found >= 0) { b = found; break; }
  }
  if (tokens[start].line !== undefined) start += tokens[start].words; // past the heading's own words
  let c = tokens[start].n !== undefined && tokens[start].v !== undefined ? tokens[start].n : 1;
  let v = 1, pendingBook = -1, buf = [], skip = 0, done = false;

  const flush = () => {
    const text = buf.filter((w) => w !== '\n').join(' ').replace(/\s+([,.;:!?])/g, '$1').trim();
    if (c && v && text) put(books, b, c, v, text);
    buf = [];
  };
  // Moves to a new chapter. Verse 1 is numbered if the next number is 1; otherwise it starts here.
  const begin = (nb, nc, i) => {
    flush();
    if (nb !== b) { b = nb; pendingBook = -1; }
    c = nc;
    const n1 = nextNum(i);
    v = n1 && numAt(n1) === 1 ? 0 : 1;
  };
  // A chapter whose number was lost: verse 1 starts after a line that ends a sentence; of those, the one
  // that leaves verse 1 closest to its usual length.
  const restart = (nb, nc) => {
    const want = counts?.[nb]?.[nc - 1]?.[0]?.length ?? 0;
    let cut = -1, best = Infinity, len = 0;
    for (let k = buf.length - 1; k > 0; k--) {
      if (buf[k] !== '\n') { len += buf[k].length + 1; continue; }
      if (!/[.!?”"’)\]]$/.test(buf[k - 1])) continue;
      const off = Math.abs(len - want);
      if (off < best) { best = off; cut = k; }
      if (!want) break;
    }
    const tail = cut > 0 ? buf.slice(cut + 1) : [];
    buf = cut > 0 ? buf.slice(0, cut) : buf;
    flush();
    if (nb !== b) { b = nb; pendingBook = -1; }
    c = nc; v = 1; buf = tail;
  };

  for (let i = start + 1; i < tokens.length && !done; i++) {
    const t = tokens[i];
    if (t.line !== undefined) {
      if (skip) skip = 0;
      buf.push('\n');
      const book = isBookLine(t.line, b + 1) ? b + 1 : isBookLine(t.line, b + 2) ? b + 2 : -1;
      if (book >= 0 && (isHeader(t.line) || t.words <= 12) && !/\d+:\d+/.test(t.line)) {
        const num = t.line.match(/ (\d+)$/);
        if (!num || +num[1] === 1) { pendingBook = book; skip = t.words; continue; }
      }
      if (isHeader(t.line) && BOOKS.some((_, k) => isRunningHead(t.line, k))) {
        const num = t.line.match(/ (\d+)$/);
        if (num && +num[1] === c + 1 && c < last(b) && isRunningHead(t.line, b)) { begin(b, c + 1, i + t.words); i += t.words; continue; }
        skip = t.words; // running header such as "GENESIS 3:5"
      }
      continue;
    }
    if (skip > 0) { skip--; continue; }
    if (t.w !== undefined) {
      if (/^(chapter|psalm|psalms)$/i.test(t.w) && tokens[i + 1]?.n !== undefined) continue;
      if (v) buf.push(t.w);
      continue;
    }
    const n = t.n;
    const atEnd = c >= last(b) || pendingBook >= 0;
    const nb = pendingBook >= 0 ? pendingBook : b + 1;
    const canNewBook = atEnd && nb < BOOKS.length;
    if (t.v !== undefined) { // "3:16" style
      if (n === c && (t.v === v + 1 || (t.v === v + 2 && counts?.[b]?.[c - 1]?.[v] === ''))) { flush(); v = t.v; }
      else if (n === c + 1 && c < last(b) && t.v === 1) { flush(); c = n; v = 1; }
      else if (n === 1 && canNewBook && t.v === 1) { flush(); b = nb; pendingBook = -1; c = 1; v = 1; }
      continue; // any other reference is a cross-reference or running header
    }
    const ahead = nextNum(i);
    // A verse the standard text leaves out (Luke 17:36 in the WEB) may be missing here too.
    const asVerse = (n === v + 1 || (n === v + 2 && counts?.[b]?.[c - 1]?.[v] === '')) && !t.alone;
    const asChapter = (n === c + 1 && c < last(b)) || (n === 1 && canNewBook);
    const opens = ahead && ahead.v === undefined && (ahead.n === 1 || ahead.n === 2);
    const full = expected(b, c) && v >= expected(b, c); // the chapter has all its verses
    if (asChapter && opens && (!asVerse || t.keyword || full || ahead.n === 1)) begin(n === 1 && canNewBook ? nb : b, n === 1 && canNewBook ? 1 : n, i);
    else if (asVerse) { flush(); v = n; }
    else if (n === 2 && v >= 2 && !t.alone && soon(i, 3) && (c < last(b) || canNewBook)) { restart(c < last(b) ? b : nb, c < last(b) ? c + 1 : 1); flush(); v = 2; }
    else if (n === c && !t.keyword) continue; // a chapter number printed apart from its text (drop capital)
    else if (!t.alone && v) buf.push(String(n)); // an ordinary number in the text
    if (b === BOOKS.length - 1 && c === last(b) && expected(b, c) && v >= expected(b, c) && buf.filter((w) => w === '\n').length > 3) done = true;
  }
  flush();
  return finish(books);
}
