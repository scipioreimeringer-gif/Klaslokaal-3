// v212: calmer screens; one rule for counting lessons (list, language page, Voortgang, teacher).
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {lessonsGiven, lessonSeconds} from '../../lib/stats.ts'; import {lessonBook} from '../../lib/lessonBook.ts';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const NOW = Date.parse('2026-12-28T12:00:00Z');
const plan = (id, day, hour = 10, status = 'scheduled') => ({id, student_id: 's', starts_at: `${day}T${hour}:00:00Z`, ends_at: `${day}T${hour}:50:00Z`, status});
const held = (id, day, lesson = null) => ({student_id: 's', lesson_date: day, session: {joint_seconds: 1500, lesson_id: lesson, id}});
const book = (agenda, classes) => lessonBook({agenda, goals: [], homework: [], words: new Map(), now: NOW, dayOf: iso => iso.slice(0, 10),
  cards: classes.map((c, i) => ({key: c.session.id, number: i + 1, date: c.lesson_date, minutes: 25, words: 0, errors: null, recording: false, analysis: null, status: 'none', language: null, legacy: false, startedAt: null, lessonId: c.session.lesson_id}))}).done.length;

test('the number of lessons is the number in the list, in every mix of agenda and classroom', () => {
  const cases = [
    [[plan('a', '2026-12-20')], [], 1], [[], [held('x', '2026-12-20')], 1],
    [[plan('a', '2026-12-20')], [held('x', '2026-12-20', 'a')], 1], [[plan('a', '2026-12-20')], [held('x', '2026-12-20')], 1],
    [[plan('a', '2026-12-20'), plan('b', '2026-12-20', 14)], [held('x', '2026-12-20', 'b')], 2],
    [[plan('a', '2026-12-20'), plan('b', '2026-12-20', 14)], [held('x', '2026-12-20')], 2],
    [[plan('a', '2026-12-20')], [held('x', '2026-12-20', 'a'), held('y', '2026-12-20')], 2],
    [[plan('a', '2026-12-20')], [held('x', '2026-12-20', 'gone')], 1],
    [[plan('a', '2026-12-20', 10, 'cancelled'), plan('b', '2026-12-30')], [], 0]];
  for (const [agenda, classes, n] of cases) { assert.equal(lessonsGiven(agenda, classes, NOW).length, n); assert.equal(book(agenda, classes), n); }
});
test('a lesson outside the classroom has the length of the agenda; XP stays for lessons in the classroom', () => {
  assert.equal(lessonSeconds(lessonsGiven([plan('a', '2026-12-20')], [], NOW)[0].session), 3000);
  assert.match(read('components/Motivation.tsx'), /lessons:d\.lessons\.length/); assert.match(read('components/Progress.tsx'), /les:lessonStats\(d\.given,p\)/);
});
test('one card for the daily exercises; the AI settings only while the AI writes the questions', () => {
  const page = read('components/StudentData.tsx'), card = read('components/WordExercises.tsx');
  assert.match(page, /<WordExercises [^\n]*earlier=\{<GrammarChoice [^\n]*\/><\/details><\/section>/); assert.doesNotMatch(card, /\(proef\)/); assert.match(card, /live \? settings : <>\{earlier\}/);
});
test('Oefenen shows no game that cannot be played', () => { assert.doesNotMatch(read('components/Learning.tsx'), /game-tile gt-'\+k\} disabled/); assert.match(read('components/Learning.tsx'), /Met meer woorden uit je lessen komt hier ook bij/); });
