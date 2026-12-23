import assert from 'node:assert/strict';
import { finishToday, DEFAULT_PLAN } from './plan.js';
import { readingStats } from './stats.js';

// Genesis to Revelation, one chapter a day: three days read, the last two in a row.
let s = { chapter: 0, streak: 0, best: 0, lastDay: null, plan: DEFAULT_PLAN };
for (const d of [1, 3, 4]) s = finishToday(s, new Date(2026, 11, d));
assert.deepEqual(s.readLog, { '2026-12-01': 1, '2026-12-03': 1, '2026-12-04': 1 });
assert.deepEqual(s.readChapters, ['0.1', '0.2', '0.3']);
const st = readingStats(s, new Date(2026, 11, 4));
assert.deepEqual([st.streak, st.best, st.yearDays, st.yearChapters], [2, 2, 3, 3]);
assert.equal(st.months.at(-1).label, 'Dec');
assert.equal(st.months.at(-1).chapters, 3);
assert.ok(st.readDays.has('2026-12-03') && !st.readDays.has('2026-12-02'));
assert.equal(st.bible, 3 / 1189);
assert.equal(st.nt, 0);
// Older saves have no log: the plan's place still counts towards the Bible covered, and the last day read shows.
const old = readingStats({ chapter: 50, streak: 1, best: 9, lastDay: '2026-12-04', plan: DEFAULT_PLAN }, new Date(2026, 11, 4));
assert.deepEqual([old.books, old.yearDays, old.best], [1, 1, 9]);
console.log('stats ok');
