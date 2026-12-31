// v244: ticking a task on the dashboard shows at once and is not undone by a list that was read before the save.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {withMarks} from '../../lib/tasks.ts';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const T = (key, done = false) => ({key, source: 'auto', role: 'teacher', title: key, priority: 'normal', due: null, done});
const open = l => l.filter(x => !x.done).map(x => x.key);

test('a ticked task leaves the open list, also when an older list comes in while saving', () => {
  const marks = new Map([['a', {done: true, saved: 0}]]);
  assert.deepEqual(open(withMarks([T('a'), T('b')], marks, 0)), ['b']);
  assert.deepEqual(open(withMarks([T('a'), T('b')], marks, 5000)), ['b'], 'still saving');
  marks.get('a').saved = 6000;
  assert.deepEqual(open(withMarks([T('a'), T('b')], marks, 5000)), ['b'], 'read before the save was done');
});
test('a list read after the save is right again, and putting back works the same way', () => {
  const marks = new Map([['a', {done: true, saved: 6000}]]);
  assert.deepEqual(open(withMarks([T('a'), T('b')], marks, 7000)), ['a', 'b']); assert.equal(marks.size, 0);
  assert.deepEqual(open(withMarks([T('a', true)], new Map([['a', {done: false, saved: 0}]]), 0)), ['a']);
});
test('the dashboard and the task page use the same tick, without reading everything again', () => {
  const o = read('components/Overview.tsx'), p = read('components/Tasks.tsx');
  assert.match(o, /markTask\(user!\.id,x,on\)/); assert.doesNotMatch(o, /tasksChanged|task_dismissals/); assert.match(o, /finish\(last,false\)/);
  assert.match(p, /async function toggle\(x:Task\)\{setMsg\(''\);const error=await markTask/);
});
