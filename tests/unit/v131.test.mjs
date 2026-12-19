// v131: the lesson lengths used last.
import test from 'node:test'; import assert from 'node:assert/strict';
import {addRecent, readRecent, seedRecent} from '../../lib/durations.ts';
test('newest first, no doubles, at most five, only real lengths', () => {
  assert.deepEqual(addRecent([50, 25, 60], 25), [25, 50, 60]);
  assert.deepEqual(addRecent([50, 25, 60, 45, 30], 35), [35, 50, 25, 60, 45]);
  assert.deepEqual(seedRecent([50, 50, 5, 25, 9999, 25]), [50, 25]);
});
test('removing all of them stays empty; nothing stored or broken data = not set yet', () => {
  assert.deepEqual(readRecent('[]'), []); assert.equal(readRecent(null), null); assert.equal(readRecent('{x'), null); assert.deepEqual(readRecent('[25,"x",25,50]'), [25, 50]);
});
