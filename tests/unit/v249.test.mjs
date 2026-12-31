import test from 'node:test';
import assert from 'node:assert/strict';
import {bookingMode, creditText, openRequests} from '../../lib/requests.ts';
import {noteHref, noteText, notesFor} from '../../lib/notifications.ts';
import {teacherTasks} from '../../lib/tasks.ts';

test('within the paid lessons = book, otherwise = a proposal', () => {
  assert.deepEqual([bookingMode(undefined, 1), bookingMode(null, 9), bookingMode(3, 3), bookingMode(3, 4), bookingMode(0, 1)], ['loading', 'book', 'book', 'request', 'request']);
  assert.deepEqual([creditText(1, 1), creditText(4, 2), creditText(2, 4)].map(x => x.length), [1, 2, 3]);
});
test('who sees which proposal', () => {
  const now = Date.parse('2027-01-10T10:00:00Z'), r = (id, student_id, status, starts_at = '2027-01-12T10:00:00Z', decided_at = null) => ({id, student_id, status, starts_at, ends_at: starts_at, timezone: 'UTC', weeks: 1, decided_at});
  const x = openRequests([r('a', 's', 'pending'), r('b', 's', 'declined', undefined, '2027-01-09T10:00:00Z'), r('c', 's', 'pending', '2027-01-09T10:00:00Z'), r('d', 'me', 'declined', undefined, '2027-01-09T10:00:00Z'), r('e', 'me', 'declined', undefined, '2027-01-01T10:00:00Z'), r('f', 'me', 'pending')], new Set(['me']), now);
  assert.deepEqual([x.teach.map(y => y.id), x.learn.map(y => y.id)], [['a'], ['d', 'f']]);
});
test('notification and task', () => {
  assert.deepEqual(noteText({kind: 'lesson_request', data: {count: 3}}), ['Voorstel voor {0} lessen', 3]);
  assert.equal(noteHref({kind: 'lesson_request', ref_id: 'r', student_id: 's', data: {}}), '/agenda?voorstel=r');
  assert.equal(notesFor([{kind: 'lesson_request', student_id: 's'}], 'teacher', new Set()).length, 1);
  const d = {students: [{id: 's', name: 'Ana'}], upcomingLessons: [], submissions: [], failedReports: [], requests: [{id: 'r', student_id: 's', starts_at: '2027-01-12T10:00:00Z'}]};
  assert.deepEqual(teacherTasks(d, Date.parse('2027-01-10T10:00:00Z'), 'UTC').map(t => [t.key, t.arg]), [['request:r', 'Ana']]);
  assert.equal(teacherTasks(d, Date.parse('2027-01-13T10:00:00Z'), 'UTC').length, 0);
});
