// v181: a notification for the learner when feedback about a lesson is shared.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NOTE_KINDS, noteHref, noteLink, noteText, notesFor} from '../../lib/notifications.ts';
import {toShare} from '../../lib/lessonShare.ts';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const n = {id: 'n1', kind: 'feedback_lesson', student_id: 's', ref_id: 'r', data: {key: 'day-s-2026-12-20', day: '2026-12-20'}, created_at: '2026-12-27T12:00:00Z', read_at: null};

test('the notification opens exactly that lesson', () => {
  assert.ok(NOTE_KINDS.includes('feedback_lesson')); assert.deepEqual(noteText(n), ['Feedback op je les']);
  assert.equal(noteHref(n), '/mijn-profiel?student=s&tab=lessen&les=day-s-2026-12-20'); assert.match(noteLink(n), /&melding=n1$/);
  assert.equal(notesFor([n], 'student', new Set(['s'])).length, 1); assert.equal(notesFor([n], 'teacher', new Set(['s'])).length, 0);
});
test('read only when the feedback is on the screen, up to that version', () => {
  assert.equal(toShare({data: {feedback: 'a', updated_at: 'v'}, error: null}, {data: [], error: null}, []).updatedAt, 'v');
  assert.match(read('components/StudentLesson.tsx'), /kinds:\['feedback_lesson'\],match:\{key:c\.key\},until:share\.updatedAt/);
  assert.match(read('components/StudentLessons.tsx'), /useArrived\(!!book&&!!openKey/);
  assert.doesNotMatch(read('lib/lessonShare.ts'), /updated_at: new Date/);
});
test('the SQL only adds, and never puts the text in a notification', () => {
  const s = read('supabase/v181.sql').replace(/--.*$/gm, ''); assert.doesNotMatch(s, /\bdrop (table|column)|truncate|delete from/i);
  assert.doesNotMatch(s, /jsonb_build_object\([^)]*new\.(feedback|pronunciation)/);
});
