// v175: Mijn lessen in three groups with the topic as title.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {homeworkState, lessonBook, shortText} from '../../lib/lessonBook.ts';
const read = f => readFileSync(f, 'utf8'), now = Date.parse('2026-12-27T12:00:00Z');
const card = (o = {}) => ({key: 's1', number: 1, date: '2026-12-20', minutes: 60, words: 0, errors: null, recording: false, analysis: null, status: 'none', language: 'pt', legacy: false, startedAt: '2026-12-20T18:02:00Z', lessonId: null, ...o});
const plan = (id, day, status = 'scheduled') => ({id, starts_at: day + 'T18:00:00Z', ends_at: day + 'T19:00:00Z', status});
const book = o => lessonBook({cards: [], agenda: [], goals: [], homework: [], words: new Map(), now, dayOf: s => s.slice(0, 10), ...o});
test('planned (soonest first), done (newest first), cancelled and missed; nothing twice', () => {
  const b = book({cards: [card({lessonId: 'a'}), card({key: 's2', number: 2, date: '2026-12-22'})], agenda: [plan('z', '2027-01-09'), plan('y', '2027-01-02'), plan('a', '2026-12-20', 'completed'), plan('b', '2026-12-22'), plan('c', '2026-12-10', 'completed'), plan('d', '2026-12-29', 'cancelled'), plan('e', '2026-12-01', 'no_show')]});
  assert.deepEqual(b.upcoming.map(x => x.id), ['y', 'z']); assert.deepEqual(b.done.map(x => x.key), ['s2', 's1', 'plan-c']); assert.deepEqual(b.cancelled.map(x => x.id), ['d', 'e']);
  assert.equal(b.done[1].startedAt, '2026-12-20T18:00:00Z', 'the planned time'); assert.equal(b.done[2].card, null);
});
test('a lesson that is going on now is still upcoming', () => assert.equal(book({agenda: [{...plan('n', '2026-12-27'), starts_at: '2026-12-27T11:30:00Z', ends_at: '2026-12-27T12:30:00Z'}]}).upcoming.length, 1));
test('title: planned topics, else the published report; an unpublished report is never used', () => {
  const final = {version: 2, covered: [{label: 'Bestellen'}, {label: 'Verleden tijd'}, {label: 'Derde'}], report: {summary: 'Eerste zin. Tweede zin. Derde zin.'}}, a = {id: 'r', lesson_date: '2026-12-20', status: 'approved', final};
  const one = book({cards: [card({analysis: a, status: 'approved'})]}).done[0]; assert.equal(one.title, 'Bestellen · Verleden tijd'); assert.equal(one.summary, 'Eerste zin. Tweede zin.'); assert.equal(one.topic, 'Bestellen');
  assert.equal(book({cards: [card({analysis: a, status: 'approved'})], goals: [{lesson_date: '2026-12-20', title: 'Weekend'}]}).done[0].title, 'Weekend');
  const hidden = book({cards: [card({analysis: a, status: 'ready'})]}).done[0]; assert.equal(hidden.title + hidden.summary, '');
});
test('homework of the lesson: open wins, checked only when all is checked, nothing linked = nothing shown', () => {
  const h = (submitted, checked) => ({id: 'h', lesson_id: 'a', analysis_id: null, submitted, checked});
  assert.equal(homeworkState([]), null); assert.equal(homeworkState([h(true, true), h(false, false)]), 'open'); assert.equal(homeworkState([h(true, true), h(true, false)]), 'handed'); assert.equal(homeworkState([h(true, true)]), 'checked');
  assert.equal(book({cards: [card({lessonId: 'a'}), card({key: 's2', date: '2026-12-21'})], homework: [h(false, false)]}).done.map(x => x.homework).join(), ',open');
  assert.equal(shortText('Woord '.repeat(80)).length <= 221, true);
});
test('only published homework, never a note of the teacher; the teacher keeps the old list', () => {
  const c = read('components/StudentLessons.tsx'); assert.match(c, /\.not\('published_at','is',null\)/); assert.doesNotMatch(c, /select\('[^']*\bnote\b/);
  const w = read('components/StudentData.tsx'); assert.match(w, /<>\s*<h3><History [^>]*\/> \{t\("Gegeven lessen"\)\}/); assert.match(w, /viewer==='teacher'&&\(card\?/); assert.match(w, /viewer==='student'&&<StudentLessons openKey=\{les\}/);
});
