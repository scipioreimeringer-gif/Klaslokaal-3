// v179: every ready-made lesson stands at the right topic of the learning line, by itself.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lessonIndex, lessonKeysOf, topicOfLesson} from '../../lib/curriculum/lessons.ts';
import {CURRICULUM} from '../../lib/curriculum/registry.ts';
const read = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const COUNT = {nl: {A0: 6, A1: 31, A2: 30, B1: 29, B2: 23, C1: 15, C2: 9}, pt: {A1: 17, A2: 14, B1: 15, B2: 17, C1: 12, C2: 5}};

test('pt, en, es, fr, de: lesson number = topic number; the Dutch list only names lessons that exist', () => {
  assert.deepEqual(lessonKeysOf('de-a2-05'), ['de A2-05']); assert.deepEqual(lessonKeysOf('ptbr-a1-03'), ['pt A1-03']); assert.deepEqual(lessonKeysOf('nt2-a1-05'), ['nl A1-10', 'nl A1-11']);
  assert.equal(topicOfLesson('nl', 'A1', 11), 'nt2-a1-05'); assert.equal(topicOfLesson('nl', 'A1', 31), ''); assert.deepEqual(lessonKeysOf('onbekend'), []);
  for (const t of CURRICULUM) for (const k of lessonKeysOf(t.code)) { const [s, l] = k.split(' '), [lv, n] = l.split('-'); assert.equal(s, t.subject); if (COUNT[s]) assert.ok(+n >= 1 && +n <= COUNT[s][lv], t.code + ' ' + k); }
  for (const t of CURRICULUM) if (t.level !== '-') assert.ok(lessonKeysOf(t.code).length, t.code + ' has no lesson');
});
test('own lessons never take the place of the series; lessons without a topic stay visible', () => {
  const it = (lesson_no, shared, title, pdf_path = 'x') => ({subject: 'nl', level: 'A1', lesson_no, shared, title, pdf_path});
  const x = lessonIndex([it(10, true, 'Lidwoorden 1'), it(11, true, 'Lidwoorden 2'), it(10, false, 'Mijn eigen les'), it(31, true, 'Bericht'), it(12, true, 'zonder pdf', null)]);
  assert.deepEqual(x.of('nt2-a1-05').map(i => i.title), ['Lidwoorden 1', 'Lidwoorden 2']); assert.deepEqual(x.of('nt2-a1-06'), []);
  assert.deepEqual(x.rest('nl', 'A1').map(i => i.title), ['Mijn eigen les', 'Bericht']);
});
test('A0 shows its whole series, in every language', () => {
  const it = (subject, lesson_no) => ({subject, level: 'A0', lesson_no, shared: true, title: 'x' + lesson_no, pdf_path: 'x'});
  const all = [1, 2, 3, 4, 5, 6].flatMap(n => [it('nl', n), it('pt', n)]), x = lessonIndex(all);
  assert.equal(x.rest('nl', 'A0').length, 6); assert.equal(x.rest('pt', 'A0').length, 6); assert.equal(x.of('nt2-a1-02').length, 1);
});
test('only teachers get the lessons at the learning line; the classroom list starts at the level of the student', () => {
  assert.match(read('components/LearningPath.tsx'), /useTopicLessons\(teacher\)/); assert.match(read('components/LearningPath.tsx'), /\{teacher&&<div className="row wrap nt2-acts"><LessonButtons/);
  assert.match(read('app/leerlijnen/page.tsx'), /useTopicLessons\(canTeach&&mode==='teacher'\)/); assert.match(read('public/legacy/index.html'), /b\.libraryStart\(\)/);
});
