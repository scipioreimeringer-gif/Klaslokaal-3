// v171: AI draft feedback on homework = a few short grammar points.
import test from 'node:test'; import assert from 'node:assert/strict';
import {feedbackText} from '../../lib/homework/feedback.ts';
test('two short lists, without markdown', () => {
  assert.equal(feedbackText({good: ['**lidwoorden**'], improve: ['- woordvolgorde: morgen ga ik', 'spelling: *uit eten*']}),
    'Dit gaat goed:\n- lidwoorden\n\nDit gaat minder goed:\n- woordvolgorde: morgen ga ik\n- spelling: uit eten');
});
test('at most 2 + 3 points; long, empty and double points are dropped', () => {
  const t = feedbackText({good: ['a', 'a', 'b', 'c'], improve: ['x'.repeat(200), ' ', 'd', 'e', 'f', 'g']});
  assert.equal(t, 'Dit gaat goed:\n- a\n- b\n\nDit gaat minder goed:\n- d\n- e\n- f');
});
test('an empty list has no heading; nothing at all gives an empty text', () => {
  assert.equal(feedbackText({good: [], improve: ['d']}), 'Dit gaat minder goed:\n- d');
  assert.equal(feedbackText({good: [], improve: []}), '');
});
