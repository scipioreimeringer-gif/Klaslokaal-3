// v232: the daily exercises never keep a learner waiting without a word
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {within} from '../../lib/within.ts';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

test('something slow is left behind, something quick is used, a failure stays a failure', async () => {
  assert.equal(await within(new Promise(() => {}), 20, 'without'), 'without');
  assert.equal(await within(Promise.resolve('yes'), 1000, 'without'), 'yes');
  await assert.rejects(within(Promise.reject(new Error('x')), 1000, ''), /x/);
  assert.ok(Number(/GLOSS_WAIT = (\d+)/.exec(read('lib/learning.ts'))[1]) <= 5000);
});
test('without the answer of the server the stored meaning is shown', () => {
  assert.match(read('lib/learning.ts'), /gloss: g\.glosses\[i\.id\] \|\| \(i as \{gloss\?: Gloss \| null\}\)\.gloss/);
});
test('the practice screen has no bare spinner while loading, and the spinner keeps its size', () => {
  assert.match(read('app/style.css'), /\.is-focus \.route-in \.loader\{flex:none;width:34px/);
  assert.doesNotMatch(read('app/oefenen/dagelijks/page.tsx'), /loader small/);
  const r = read('components/DailyRoute.tsx'); assert.match(r, /<Waiting failed=\{failed\|\|broken\}\/>/);
  for (const f of ['components/PracticeMode.tsx', 'components/OneWait.tsx']) assert.match(read(f), /role="alert"[\s\S]{0,300}<TryAgain\/>/); // v257: also in the one waiting screen
});
