import assert from 'node:assert/strict';
import { godSpans, segments } from './godWords.js';

const words = (verses) => godSpans(verses).map((r, v) => r?.map(([a, z]) => verses[v].slice(a, z)));
// Quoted speech after "God said", carried over two verses; someone else's quote stays plain.
assert.deepEqual(words([
  'And God said, “Let there be light,” and there was light.',
  'God said, “Behold, I have given you every herb.',
  'It will be your food.” And it was so.',
  'Moses said, “Who am I?”',
  'This is what the LORD says:',
  '“Do not fear, for I have redeemed you.”',
]), [['“Let there be light,”'], ['“Behold, I have given you every herb.'], ['It will be your food.”'], undefined, undefined, ['“Do not fear, for I have redeemed you.”']]);
// KJV style, no quotation marks: from after "said," to the end of the verse.
assert.deepEqual(words(['And God said, Let there be light: and there was light.', 'And God saw the light.']),
  [['Let there be light: and there was light.'], undefined]);
assert.deepEqual(segments('He said, “Come and see.” They came.', [[9, 24]], [[9, 14]]), [
  { text: 'He said, ', red: false, bold: false }, { text: '“Come', red: true, bold: true },
  { text: ' and see.”', red: true, bold: false }, { text: ' They came.', red: false, bold: false }]);
assert.deepEqual(segments('plain', undefined, undefined), [{ text: 'plain', red: false, bold: false }]);
console.log('god words ok');
