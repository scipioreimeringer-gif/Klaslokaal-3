// v175: notifications: text, exact link, relative time, and the rules of when something counts as read.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {agoText, homeworkHref, NOTE_KINDS, noteHref, noteLink, notesFor, noteText} from '../../lib/notifications.ts';
import {studentTasks} from '../../lib/tasks.ts';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const T = (kind, data, who = '') => { const [k, ...v] = noteText({kind, data}, who); return k.replace(/\{(\d)\}/g, (_, i) => v[i]); };

test('texts: what, and from whom', () => {
  assert.equal(T('homework_new', {title: 'Werkwoorden'}), 'Nieuw huiswerk: Werkwoorden');
  assert.equal(T('homework_new', {title: 'Huiswerk op maat', topics: ['Inversie']}), 'Nieuw huiswerk: Inversie');
  assert.equal(T('homework_feedback', {title: 'Werkwoorden'}), 'Feedback op je huiswerk: Werkwoorden');
  assert.equal(T('message_new', {}, 'Anna'), 'Nieuw bericht van Anna'); assert.equal(T('message_new', {count: 3}, 'Anna'), '3 nieuwe berichten van Anna');
  assert.equal(T('words_added', {count: 1}), 'Nieuw woord in je woordenlijst'); assert.equal(T('words_added', {count: 12}), '12 nieuwe woorden in je woordenlijst');
});
test('every notification leads to its own content', () => {
  const n = (kind, data = {}) => noteHref({kind, student_id: 's', ref_id: 'r', data});
  assert.equal(n('homework_new'), '/mijn-profiel?student=s&tab=huiswerk&werk=homework%3Ar'); assert.equal(n('homework_feedback'), homeworkHref('s', 'r'));
  assert.equal(n('homework_done'), '/leerlingen?student=s&tab=huiswerk&werk=homework%3Ar'); assert.equal(n('lesson_planned'), '/agenda?les=r'); assert.equal(n('message_new'), '/?chat=s'); assert.equal(n('words_added'), '/mijn-profiel?student=s&tab=woorden');
  for (const kind of NOTE_KINDS) if (kind !== 'message_new') assert.match(noteLink({id: 'n1', kind, student_id: 's', ref_id: 'r', data: {}}), /\?.*&melding=n1$/, kind);
  assert.equal(studentTasks({submittedAssignmentIds: [], assignments: [{id: 'r', title: 'x', student_id: 's', due_at: null, published_at: 'x'}], nextLessons: [], pendingConsents: []}, 0)[0].href, homeworkHref('s', 'r'));
});
test('relative time', () => {
  const now = Date.parse('2026-12-27T12:00:00Z'), a = m => agoText(new Date(now - m * 60e3).toISOString(), now, 'nl-NL');
  assert.equal(a(0.5), null); assert.equal(a(-3), null); assert.equal(a(5), '5 minuten geleden'); assert.equal(a(125), '2 uur geleden'); assert.equal(a(60 * 24 * 3), '3 dagen geleden'); assert.match(a(60 * 24 * 9), /18 december/);
});
test('teacher and learner in one account: each profile its own; a kind from a later version is skipped', () => {
  const l = [{student_id: 'mine', kind: 'homework_new'}, {student_id: 'other', kind: 'homework_done'}, {student_id: 'other', kind: 'later'}];
  assert.deepEqual(notesFor(l, 'student', new Set(['mine'])), [l[0]]); assert.deepEqual(notesFor(l, 'teacher', new Set(['mine'])), [l[1]]);
});
test('the kinds are the same in the database; opening the bell marks nothing; tasks do not keep the red dot', () => {
  const sql = read('supabase/v175.sql'), kinds = read('supabase/v181.sql'), bell = read('components/Bell.tsx'); for (const k of NOTE_KINDS) assert.ok(kinds.includes(`'${k}'`), k);
  assert.doesNotMatch(bell, /notifications_read'|badgeCount/); assert.match(bell, /count=unread\.length/);
  const seen = sql.slice(sql.indexOf('function public.notifications_seen'), sql.indexOf('function public.notification_read(')); assert.doesNotMatch(seen, /homework_|assignments|chat_messages/, 'seeing never touches the work');
});
