// v173: student menu with one place per question, and notes that are only for the teacher.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {clearNote, goalNotes, withNote} from '../../lib/teacherNotes.ts';
const read = f => readFileSync(f, 'utf8');
test('menu: Mijn lessen and a language no longer open the same view; account items have their own pages', () => {
  const nav = read('components/Nav.tsx');
  assert.match(nav, /const LESSONS_HREF='\/mijn-profiel\?tab=lessen'/);
  assert.match(nav, /studentAccount=\[\{href:'\/docenten'.*\{href:'\/betalingen'.*\{href:'\/account'/);
  assert.match(nav, /<Suspense fallback=\{null\}><TabWatch/, 'reading the address stays inside Suspense');
  assert.match(read('app/betalingen/page.tsx'), /mode==='teacher'\?<PaymentsPage\/>/, 'the page of the teacher is unchanged');
  assert.match(read('app/docenten/page.tsx'), /<MyTeachers/, 'v198: the teachers are on their own page, not on the dashboard');
});
test('notes: shown from the teacher table; a text still in the old column wins', () => {
  const rows = withNote([{id: 'a', note: ''}, {id: 'b', note: 'oud'}, {id: 'c'}], new Map([['a', 'x'], ['b', 'y']]), r => r.id);
  assert.deepEqual(rows.map(r => r.note), ['x', 'oud', undefined]);
});
const fake = res => { const calls = []; const q = {select: () => q, update: v => (calls.push(v), q), eq: () => q, then: (f, g) => Promise.resolve(res).then(f, g)}; return {calls, from: () => q}; };
test('a database without v173.sql: no notes and no error; a real error is reported', async () => {
  const miss = {data: null, error: {code: 'PGRST205', message: 'Could not find the table public.goal_progress_notes'}};
  assert.equal((await goalNotes(fake(miss), 's')).size, 0); assert.equal(await clearNote(fake(miss), {student: 's', goal: 'g'}), '');
  assert.equal(await clearNote(fake({error: {code: '08006', message: 'network'}}), {lessonGoal: 'l'}), 'network');
  const ok = fake({error: null}); assert.equal(await clearNote(ok, {historyOf: 's'}), ''); assert.deepEqual(ok.calls, [{history: ''}]);
});
