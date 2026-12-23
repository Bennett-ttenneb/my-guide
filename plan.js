// Reads the whole Bible in order, one chapter per finished day.
export const BOOKS = [
  ['Genesis', 50], ['Exodus', 40], ['Leviticus', 27], ['Numbers', 36], ['Deuteronomy', 34],
  ['Joshua', 24], ['Judges', 21], ['Ruth', 4], ['1 Samuel', 31], ['2 Samuel', 24],
  ['1 Kings', 22], ['2 Kings', 25], ['1 Chronicles', 29], ['2 Chronicles', 36], ['Ezra', 10],
  ['Nehemiah', 13], ['Esther', 10], ['Job', 42], ['Psalms', 150], ['Proverbs', 31],
  ['Ecclesiastes', 12], ['Song of Solomon', 8], ['Isaiah', 66], ['Jeremiah', 52], ['Lamentations', 5],
  ['Ezekiel', 48], ['Daniel', 12], ['Hosea', 14], ['Joel', 3], ['Amos', 9],
  ['Obadiah', 1], ['Jonah', 4], ['Micah', 7], ['Nahum', 3], ['Habakkuk', 3],
  ['Zephaniah', 3], ['Haggai', 2], ['Zechariah', 14], ['Malachi', 4],
  ['Matthew', 28], ['Mark', 16], ['Luke', 24], ['John', 21], ['Acts', 28],
  ['Romans', 16], ['1 Corinthians', 16], ['2 Corinthians', 13], ['Galatians', 6], ['Ephesians', 6],
  ['Philippians', 4], ['Colossians', 4], ['1 Thessalonians', 5], ['2 Thessalonians', 3], ['1 Timothy', 6],
  ['2 Timothy', 4], ['Titus', 3], ['Philemon', 1], ['Hebrews', 13], ['James', 5],
  ['1 Peter', 5], ['2 Peter', 3], ['1 John', 5], ['2 John', 1], ['3 John', 1],
  ['Jude', 1], ['Revelation', 22],
];

export const TOTAL_CHAPTERS = BOOKS.reduce((n, [, c]) => n + c, 0);

// index 0 = Genesis 1 = { book: 0, chapter: 1 }; wraps back to Genesis after Revelation 22
export function chapterAt(index) {
  let i = ((index % TOTAL_CHAPTERS) + TOTAL_CHAPTERS) % TOTAL_CHAPTERS;
  for (let book = 0; book < BOOKS.length; book++) {
    if (i < BOOKS[book][1]) return { book, chapter: i + 1 };
    i -= BOOKS[book][1];
  }
}

export const chapterName = ({ book, chapter }) => `${BOOKS[book][0]} ${chapter}`;

// Next/previous chapter, crossing book boundaries and wrapping at the ends.
export function step({ book, chapter }, delta) {
  let index = chapter - 1 + delta;
  for (let b = 0; b < book; b++) index += BOOKS[b][1];
  return chapterAt((index + TOTAL_CHAPTERS) % TOTAL_CHAPTERS);
}

// Local calendar day as YYYY-MM-DD.
export function dayKey(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

// Called when today's reading is finished: advances the plan by one day. Returns the new saved state.
export function finishToday(state, today = new Date()) {
  const key = dayKey(today);
  if (state.lastDay === key) return state;
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const streak = state.lastDay === dayKey(yesterday) ? state.streak + 1 : 1;
  return logRead(state, { ...state, lastDay: key, streak, best: Math.max(state.best, streak), chapter: dayEnd(state.plan, daysDone(state.plan, state.chapter) + 1) }, today);
}

// Adds the plan days just finished (state → next) to the reading log: readLog counts chapters per day,
// readChapters keeps every chapter ever read as "book.chapter", for the stats screen. Unmarking keeps the log.
export function logRead(state, next, today = new Date()) {
  const from = daysDone(state.plan, state.chapter);
  const to = daysDone(next.plan, next.chapter);
  if (to <= from) return next;
  const read = range(from + 1, to).flatMap((n) => dayChapters(next.plan, n)).map(({ book, chapter }) => `${book}.${chapter}`);
  const key = dayKey(today);
  return { ...next, readLog: { ...state.readLog, [key]: (state.readLog?.[key] ?? 0) + read.length },
    readChapters: [...new Set([...(state.readChapters ?? []), ...read])] };
}

// Streak to show: a missed day means it is already broken.
export function currentStreak(state, today = new Date()) {
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  return [dayKey(today), dayKey(yesterday)].includes(state.lastDay) ? state.streak : 0;
}

// Reading plans. Each plan is one or more lists of chapters ("parts"); every day reads an even slice of each part,
// so Psalms and Proverbs gives some psalms plus one proverb a day, and a 365-day plan really ends on day 365.
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const OT = range(0, 38);
const NT = range(39, 65);
// By book, roughly in the order the events happened or the books were written.
const CHRONO = ['Genesis', 'Job', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'Ruth', '1 Samuel', '2 Samuel',
  '1 Chronicles', 'Psalms', '1 Kings', 'Proverbs', 'Ecclesiastes', 'Song of Solomon', '2 Chronicles', '2 Kings', 'Jonah', 'Amos', 'Hosea',
  'Joel', 'Isaiah', 'Micah', 'Nahum', 'Zephaniah', 'Habakkuk', 'Jeremiah', 'Lamentations', 'Obadiah', 'Ezekiel', 'Daniel', 'Ezra', 'Haggai',
  'Zechariah', 'Esther', 'Nehemiah', 'Malachi', 'Matthew', 'Mark', 'Luke', 'John', 'Acts', 'James', 'Galatians', '1 Thessalonians',
  '2 Thessalonians', '1 Corinthians', '2 Corinthians', 'Romans', 'Ephesians', 'Philippians', 'Colossians', 'Philemon', '1 Timothy', 'Titus',
  '1 Peter', 'Hebrews', '2 Timothy', '2 Peter', 'Jude', '1 John', '2 John', '3 John', 'Revelation'].map((n) => BOOKS.findIndex(([b]) => b === n));
export const PLANS = {
  canon: { label: 'Genesis to Revelation', parts: [[...OT, ...NT]] },
  nt: { label: 'New Testament first', parts: [[...NT, ...OT]] },
  both: { label: 'Old and New Testament together', parts: [OT, NT] },
  chrono: { label: 'In the order it happened', parts: [CHRONO] },
  ntonly: { label: 'New Testament only', parts: [NT], days: 90 },
  gospels: { label: 'The four Gospels', parts: [range(39, 42)], days: 30 },
  psalms: { label: 'Psalms and Proverbs', parts: [[18], [19]], days: 31 },
};
export const PLAN_ORDERS = Object.fromEntries(Object.entries(PLANS).map(([id, p]) => [id, p.label]));
export const DEFAULT_PLAN = { days: TOTAL_CHAPTERS, order: 'canon' };

const chaptersOf = (books) => books.flatMap((book) => range(1, BOOKS[book][1]).map((chapter) => ({ book, chapter })));
const partsCache = {};
const partsOf = (plan = DEFAULT_PLAN) => (partsCache[plan.order] ??= (PLANS[plan.order] ?? PLANS.canon).parts.map(chaptersOf));
// Chapters in the whole plan, and the most days it can be spread over (every day must read at least one chapter).
export const planTotal = (plan) => partsOf(plan).reduce((n, p) => n + p.length, 0);
export const planMaxDays = (plan) => Math.max(...partsOf(plan).map((p) => p.length));
export const planDays = (plan = DEFAULT_PLAN) => Math.min(plan.days, planMaxDays(plan));
const partEnd = (part, plan, n) => Math.floor((Math.min(Math.max(n, 0), planDays(plan)) * part.length) / planDays(plan));
export const dayEnd = (plan, n) => partsOf(plan).reduce((sum, part) => sum + partEnd(part, plan, n), 0); // chapters read by the end of day n
// Whole plan days covered by the first `chapter` chapters.
export function daysDone(plan, chapter) {
  let n = Math.floor((chapter * planDays(plan)) / planTotal(plan));
  while (n < planDays(plan) && dayEnd(plan, n + 1) <= chapter) n++;
  while (n > 0 && dayEnd(plan, n) > chapter) n--;
  return n;
}
// Average chapters a day, for display ("3.3").
export const perDay = (plan = DEFAULT_PLAN) => Math.round((planTotal(plan) / planDays(plan)) * 10) / 10;

// The n-th chapter of the plan read straight through, as { book, chapter }.
export const planChapter = (plan = DEFAULT_PLAN, n) => partsOf(plan).flat()[n];

// Switching plans keeps your place in the one you leave, so switching back carries on where you were.
export function switchPlan(state, order, today = new Date()) {
  const old = state.plan ?? DEFAULT_PLAN;
  if (old.order === order) return state;
  const savedPlans = { ...state.savedPlans, [old.order ?? 'canon']: { ...old, chapter: state.chapter } };
  const { chapter = 0, ...plan } = savedPlans[order] ?? { order, days: PLANS[order].days ?? 365, start: dayKey(today) };
  return { ...state, plan, chapter, savedPlans };
}

// Today's chapters (state.chapter counts chapters of the plan already finished).
export const todaysReading = (state) => {
  const done = daysDone(state.plan, state.chapter);
  const day = state.lastDay === dayKey() ? Math.max(done, 1) : done + 1;
  return dayChapters(state.plan, Math.min(day, planDays(state.plan)));
};

export const planProgress = (state) => Math.min(state.chapter / planTotal(state.plan), 1);

// Whole days between two YYYY-MM-DD keys.
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

// Where the plan stands today: day number (1 = start day), days completed, and days behind schedule.
export function planStatus(state, today = new Date()) {
  const completed = daysDone(state.plan, state.chapter);
  const day = daysBetween(state.plan?.start ?? dayKey(today), dayKey(today)) + 1;
  const doneToday = state.lastDay === dayKey(today);
  const total = planDays(state.plan);
  return { day, completed, total, behind: Math.max(0, Math.min(doneToday ? day : day - 1, total) - completed) };
}

// The chapters of plan day n (1-based).
export const dayChapters = (plan, n) => partsOf(plan).flatMap((part) => part.slice(partEnd(part, plan, n - 1), partEnd(part, plan, n)));

// Marks plan days 1..n as read (or unmarks down to n). Reaching today's day counts for the streak.
export function markThrough(state, n, today = new Date()) {
  const { day } = planStatus(state, today);
  const next = logRead(state, { ...state, chapter: dayEnd(state.plan, n) }, today);
  const key = dayKey(today);
  if (n >= day && state.lastDay !== key) {
    const streak = currentStreak(state, today) + 1;
    return { ...next, lastDay: key, streak, best: Math.max(state.best, streak) };
  }
  if (n < day && state.lastDay === key) {
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    return { ...next, lastDay: state.streak > 1 ? dayKey(yesterday) : null, streak: Math.max(state.streak - 1, 0) };
  }
  return next;
}
