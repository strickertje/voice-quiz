import assert from 'node:assert/strict';
import { checkAnswer } from '../match.js';
import { QUESTIONS } from '../questions.js';

const [paris, spider, mars] = QUESTIONS.map((q) => q.answers);

const cases = [
  [paris, 'Paris', true],
  [paris, "I think it's Paris", true],
  [paris, 'Paris, France', true],
  [paris, 'Parijs', true],
  [paris, 'PARÍS', true],
  [paris, 'London', false],
  [paris, '', false],
  [spider, '8', true],
  [spider, 'eight', true],
  [spider, 'it has eight legs', true],
  [spider, 'ate', true],
  [spider, '18', false],
  [spider, 'six', false],
  [mars, 'Mars', true],
  [mars, 'the red planet is mars', true],
  [mars, 'Venus', false],
  [mars, 'Marseille', false],
  [mars, 'Jupiter', false],
];

let failed = 0;
for (const [accepted, said, expected] of cases) {
  const { correct } = checkAnswer([said], accepted);
  const ok = correct === expected;
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} "${said}" -> ${correct} (expected ${expected})`);
}

assert.equal(checkAnswer(['London', 'Paris'], paris).correct, true, 'second alternative should count');
assert.equal(checkAnswer(['  ', 'Mars'], mars).heard, 'Mars', 'heard is first non-empty alternative');
console.log('ok   alternatives');

if (failed) {
  console.log(`${failed} failed`);
  process.exit(1);
}
console.log(`${cases.length + 1}/${cases.length + 1} passed`);
