// Finds words spoken by God in a chapter, by rule: a quotation introduced by "God said", "the LORD says",
// "Then said the LORD" and the like. No Bible file marks these, so this is a best guess.
// shortcut: speech without an introduction (most of Isaiah, "declares the LORD" after the quote) is not found;
// a hand-made list of passages would be the upgrade if readers ask.

const WHO = String.raw`(?:God|the LORD|the Lord GOD|the Lord God|the LORD God|the Lord Yahweh|Yahweh God|Yahweh|Jehovah God|Jehovah|the Lord|the Almighty|the Most High|LORD)`;
const SAID = String.raw`(?:said|says|saith|spoke|spake|speaks|answered|replied|called|commanded|declared|declares)`;
// Speaker before the quote, e.g. "And God said," / "This is what the LORD says:" / "Then said the LORD to Moses,".
const INTRO = new RegExp(String.raw`(?:\b${WHO}(?:\s+of\s+hosts|\s+of\s+Israel|\s+your\s+God|\s+his\s+God)?\s+(?:also\s+|again\s+|then\s+)?${SAID}|\b${SAID}\s+${WHO})\b[^“”"]{0,80}$`);
const BARE = new RegExp(String.raw`(?:\b${WHO}\b[^,:.;]{0,40}?\b${SAID}|\b${SAID}\s+${WHO})\b[^,:.;]{0,40}?[,:]\s*(?:and\s+${SAID}[^,:.;]{0,30}?[,:]\s*)?(?:saying[,:]\s*)?`);
const OPEN = new Set(['“', '"']);

// verses: one chapter's texts. Returns, per verse, [start, end) runs of God's words, or undefined.
// Cached per chapter array (getBible hands out the same arrays every time), so re-renders cost nothing.
const cache = new WeakMap();
export function godSpans(verses) {
  if (!cache.has(verses)) cache.set(verses, find(verses));
  return cache.get(verses);
}

function find(verses) {
  let open = false; // a quote of God's still open from the verse before
  let pending = false; // the verse before ended with an introduction and no quote yet
  return verses.map((t = '') => {
    const runs = [];
    let from = open ? 0 : -1;
    let inQuote = open;
    let last = 0; // where the text before the next quote starts
    for (let i = 0; i < t.length; i++) {
      const ch = t[i];
      const straight = ch === '"';
      if (!inQuote && OPEN.has(ch)) {
        inQuote = true;
        if (pending || INTRO.test(t.slice(last, i))) from = i;
        pending = false;
      } else if (inQuote && (ch === '”' || straight)) {
        inQuote = false;
        if (from >= 0) { runs.push([from, i + 1]); from = -1; }
        last = i + 1;
      }
    }
    if (from >= 0) runs.push([from, t.length]);
    open = from >= 0;
    if (!runs.length && !/[“”"]/.test(t)) {
      // No quotation marks at all (KJV style): the words after "God said," to the end of the verse.
      const m = t.match(BARE);
      const after = m ? m.index + m[0].length : -1;
      if (after >= 0 && after < t.length) runs.push([after, t.length]);
      pending = after === t.length; // "This is what the LORD says:" with the quote in the next verse
    } else if (!inQuote) pending = /[,:]\s*$/.test(t) && INTRO.test(t.slice(last));
    return runs.length ? runs : undefined;
  });
}

// Splits a verse into pieces for display: { text, red, bold }. red/bold: [start, end) runs, or undefined.
export function segments(text, red = [], bold = []) {
  const cuts = [...new Set([0, text.length, ...red.flat(), ...bold.flat()])].sort((a, b) => a - b);
  const inside = (runs, i) => runs.some(([a, z]) => i >= a && i < z);
  const out = [];
  for (let k = 0; k + 1 < cuts.length; k++) {
    const [a, z] = [cuts[k], cuts[k + 1]];
    const piece = { text: text.slice(a, z), red: inside(red, a), bold: inside(bold, a) };
    const prev = out[out.length - 1];
    if (prev && prev.red === piece.red && prev.bold === piece.bold) prev.text += piece.text; else out.push(piece);
  }
  return out;
}
