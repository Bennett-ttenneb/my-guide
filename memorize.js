import { dayKey } from './plan.js';

// Memory verses come back after 1, 2, 4, 7, 14, 30 then every 60 days while you know them; a miss starts again tomorrow.
export const INTERVALS = [1, 2, 4, 7, 14, 30, 60];
export const STEPS = ['Read', 'Gaps', 'First letters', 'From memory'];

const addDays = (key, n) => { const d = new Date(`${key}T12:00:00`); d.setDate(d.getDate() + n); return dayKey(d); };
export const newMemory = ({ key, ref, text, short }, today = new Date()) => ({ key, ref, text, short, added: dayKey(today), due: dayKey(today), box: 0 });
export const isDue = (m, today = new Date()) => m.due <= dayKey(today);
export function review(m, knew, today = new Date()) {
  const box = knew ? Math.min(m.box + 1, INTERVALS.length) : 0;
  return { ...m, box, due: addDays(dayKey(today), knew ? INTERVALS[box - 1] : 1) };
}
// The step to start practising at: new verses from reading, well-known ones straight from memory.
export const startStep = (m) => Math.min(m.box, STEPS.length - 1);

const WORD = /([\p{L}\p{N}])[\p{L}\p{N}'’]*/gu;
export const firstLetters = (text) => text.replace(WORD, '$1');
// Every second word blanked out, keeping its length as a hint.
export const gaps = (text) => { let i = 0; return text.replace(WORD, (w) => (i++ % 2 ? '_'.repeat(w.length) : w)); };
export const shownAt = (text, step) => [text, gaps(text), firstLetters(text), ''][step];
