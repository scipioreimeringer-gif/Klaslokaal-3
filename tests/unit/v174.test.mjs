// v174: Overzicht over all languages and one start page per language.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {answered, byDue, nextStep, otherSteps} from '../../lib/nextStep.ts';
const read = f => readFileSync(f, 'utf8'), base = {homework: 0, daily: 'open', due: 0, lesson: true, words: 5};
test('one next step: homework of the teacher first, then today, then words to repeat, then free practice', () => {
  assert.equal(nextStep({...base, homework: 1, daily: 'busy', due: 9}), 'homework');
  assert.equal(nextStep({...base, due: 9}), 'daily'); assert.equal(nextStep({...base, daily: 'busy'}), 'daily');
  assert.equal(nextStep({...base, daily: 'done', due: 9}), 'words'); assert.equal(nextStep({...base, daily: 'none'}), 'self');
});
test('the big step is never repeated below; what does not exist is left out', () => {
  assert.deepEqual(otherSteps({...base, homework: 2}), ['daily', 'words', 'lesson', 'self']);
  assert.deepEqual(otherSteps(base), ['words', 'lesson', 'self']);
  assert.deepEqual(otherSteps({homework: 0, daily: 'none', due: 0, lesson: false, words: 0}), []);
});
test('homework: first deadline first, without a date last; only real answers count', () => {
  assert.deepEqual(byDue([{id: 1, due_at: null}, {id: 2, due_at: '2026-02-02T10:00:00Z'}, {id: 3, due_at: '2026-01-02T10:00:00Z'}, {id: 4, due_at: null}]).map(x => x.id), [3, 2, 1, 4]);
  assert.equal(answered(['a', ' ', '', null, 'b'], 8), 2); assert.equal(answered(null, 8), 0); assert.equal(answered(['a', 'b', 'c'], 2), 2);
});
test('no second data source: the pages read the hooks that already exist', () => {
  for (const f of ['components/StudentOverview.tsx']) assert.doesNotMatch(read(f), /supabase\(/, f);
  const d = read('components/StudentDash.tsx'), home = d.slice(d.indexOf('export function StudentDash'), d.indexOf('/** Summary of the personal learning line'));
  assert.doesNotMatch(home, /supabase\(/); assert.match(read('components/StudentData.tsx'), /viewer==='student'&&<StudentDash /);
  assert.doesNotMatch(read('components/StudentOverview.tsx') + home, /private|\.note\b/i, 'no notes of the teacher');
});
