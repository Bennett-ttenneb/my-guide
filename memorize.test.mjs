// Run: node memorize.test.mjs
import assert from 'node:assert';
import { firstLetters, gaps, isDue, newMemory, review, startStep, shownAt } from './memorize.js';

const t = 'The Lord is my shepherd; I shall not want.';
assert.equal(firstLetters(t), 'T L i m s; I s n w.');
assert.equal(gaps(t), 'The ____ is __ shepherd; _ shall ___ want.');
assert.equal(firstLetters('the LORD’s house'), 't L h');
assert.equal(shownAt(t, 3), '');
let m = newMemory({ key: '18.23.1', ref: 'Psalm 23:1', text: t, short: 'WEB' }, new Date(2026, 11, 22));
assert.ok(isDue(m, new Date(2026, 11, 22)));
m = review(m, true, new Date(2026, 11, 22));
assert.deepEqual([m.box, m.due], [1, '2026-12-23']);
assert.ok(!isDue(m, new Date(2026, 11, 22)));
m = review(m, true, new Date(2026, 11, 23));
assert.deepEqual([m.box, m.due, startStep(m)], [2, '2026-12-25', 2]);
m = review(m, false, new Date(2026, 11, 25));
assert.deepEqual([m.box, m.due, startStep(m)], [0, '2026-12-26', 0]);
for (let i = 0; i < 10; i++) m = review(m, true, new Date(2027, 0, 1));
assert.deepEqual([m.box, m.due], [7, '2027-03-02']); // tops out at 60 days
console.log('memory ok');
