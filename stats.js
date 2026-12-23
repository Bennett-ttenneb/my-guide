import { BOOKS, TOTAL_CHAPTERS, currentStreak, dayChapters, daysDone, dayKey } from './plan.js';

const OT_CHAPTERS = BOOKS.slice(0, 39).reduce((n, [, c]) => n + c, 0);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Chapters done in a plan, read from its place (so days read before the log existed still count).
const planRead = (plan, chapter) =>
  Array.from({ length: daysDone(plan, chapter) }, (_, i) => dayChapters(plan, i + 1)).flat().map(({ book, chapter: c }) => `${book}.${c}`);

// Everything the stats screen shows, worked out from saved state.
export function readingStats(state, today = new Date()) {
  const covered = new Set([
    ...(state.readChapters ?? []),
    ...planRead(state.plan, state.chapter),
    ...Object.values(state.savedPlans ?? {}).flatMap((p) => planRead(p, p.chapter ?? 0)),
  ]);
  const days = { ...state.readLog };
  if (state.lastDay && !(state.lastDay in days)) days[state.lastDay] = 0; // read that day, chapter count unknown
  const year = String(today.getFullYear());
  const inYear = Object.entries(days).filter(([d]) => d.startsWith(year));
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth() - 5 + i, 1);
    const prefix = dayKey(d).slice(0, 7);
    return { label: MONTHS[d.getMonth()], chapters: Object.entries(days).filter(([k]) => k.startsWith(prefix)).reduce((n, [, c]) => n + c, 0) };
  });
  const ot = [...covered].filter((k) => Number(k.split('.')[0]) < 39).length;
  return {
    streak: currentStreak(state, today),
    best: state.best ?? 0,
    yearDays: inYear.length,
    yearChapters: inYear.reduce((n, [, c]) => n + c, 0),
    months,
    readDays: new Set(Object.keys(days)),
    bible: covered.size / TOTAL_CHAPTERS,
    ot: ot / OT_CHAPTERS,
    nt: (covered.size - ot) / (TOTAL_CHAPTERS - OT_CHAPTERS),
    books: BOOKS.filter(([, n], b) => Array.from({ length: n }, (_, c) => covered.has(`${b}.${c + 1}`)).every(Boolean)).length,
  };
}
