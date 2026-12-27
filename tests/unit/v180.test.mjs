// v180: a lesson for both brothers/sisters, or for one of them.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {firstStart, isForKid, lessonKids, lessonName, lessonTeacher, perKid} from '../../lib/family.ts'; import {classroomHref} from '../../lib/lessons.ts';
const r = (id, name, x = {}) => ({id, name, teacher_id: 'T', curriculum_subject: 'nl', email: 'm@x.nl', ...x});
const all = [r('1', 'Valerie'), r('2', 'Lars'), r('3', 'Piet', {email: 'p@x.nl'})], both = {id: 'l', student_id: '1', starts_at: '2027-01-01'};
test('both names by default, one name when chosen, nothing new for a single student', () => {
  assert.equal(lessonName(both, all), 'Valerie & Lars'); assert.equal(lessonName({...both, only_student: '2'}, all), 'Lars'); assert.equal(lessonName({student_id: '3'}, all), 'Piet');
  assert.equal(lessonName({student_id: 'x'}, all), ''); assert.equal(lessonKids({student_id: '3'}, all).length, 1);
  assert.equal(lessonName(both, [all[0], r('2', 'Lars', {archived_at: 'x'})]), 'Valerie'); assert.equal(lessonName(both, [all[0], r('2', 'Valerie', {curriculum_subject: 'pt'})]), 'Valerie');
  assert.equal(lessonTeacher(both, all, 'Valerie · Esther'), 'Valerie & Lars · Esther'); assert.equal(lessonTeacher({student_id: '3'}, all, 'Esther'), 'Esther');
});
test('each child sees the lesson for both, not the one for the other', () => {
  assert.ok(isForKid(both, '1', all) && isForKid(both, '2', all) && !isForKid(both, '3', all)); const one = {...both, only_student: '2'};
  assert.ok(isForKid(one, '2', all) && !isForKid(one, '1', all));
  assert.deepEqual(perKid([both, {...one, id: 'm'}, {student_id: '3', id: 'p'}, {student_id: 'x', id: 'q'}], all).map(l => l.id + l.student_id), ['l1', 'l2', 'm2', 'p3', 'qx']);
  assert.deepEqual([...firstStart(perKid([both], all))], [['1', '2027-01-01'], ['2', '2027-01-01']]);
  assert.match(classroomHref(one), /student=2&lesson=l/); assert.match(classroomHref(both), /student=1&lesson=l/);
});
test('the classroom never links a recording to the lesson of the other child', () => {
  assert.match(readFileSync('app/klaslokaal/live/page.tsx', 'utf8'), /id:l\.student_id===sid\?l\.id:null/);
  const s = readFileSync('supabase/v180.sql', 'utf8'); assert.match(s, /add column if not exists only_student/); assert.doesNotMatch(s, /delete from|truncate|drop table|drop column/i);
});
