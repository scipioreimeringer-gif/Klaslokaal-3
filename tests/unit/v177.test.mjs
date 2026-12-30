// v177: the learner's lesson page: summary, practise, look up; an own link; nothing private or unpublished.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {homeworkOf, wordsOfLesson} from '../../lib/lessonBook.ts';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8'), page = read('components/StudentLesson.tsx'), list = read('components/StudentLessons.tsx'), ws = read('components/StudentData.tsx');
test('homework: only what is linked to this lesson or its report; self-practice never', () => {
  const h = (id, lesson_id, analysis_id) => ({id, lesson_id, analysis_id}), all = [h('1', 'a', null), h('2', null, 'r'), h('3', 'b', null), h('4', null, null)];
  assert.deepEqual(homeworkOf(all, 'a', 'r').map(x => x.id), ['1', '2']); assert.deepEqual(homeworkOf(all, null, null), []);
  assert.match(list, /\.not\('published_at','is',null\)/); assert.match(list, /feedback:at\?u\?\.teacher_feedback\|\|'':''/, 'feedback only once it is shared');
});
test('two lessons on one day: the words of the other lesson are left out, words without a lesson stay', () => {
  const w = [{t: 1, lesson_id: 'a'}, {t: 2, lesson_id: 'b'}, {t: 3, lesson_id: null}];
  assert.deepEqual(wordsOfLesson(w, 'a', true).map(x => x.t), [1, 3]); assert.equal(wordsOfLesson(w, 'a', false).length, 3); assert.equal(wordsOfLesson(w, null, true).length, 3);
});
test('order: summary, practise, look up; the report only when published; no note for the teacher and no AI on opening', () => {
  const i = ["title={t('Samenvatting')}", '<section className="sl-steps"', '<div className="sl-cols">', '<LessonStats'].map(s => page.indexOf(s)); assert.ok(i.every((x, n) => x > 0 && (!n || x > i[n - 1])), i.join());
  assert.match(page, /c\.status==='approved'&&f\?\.version===2/); assert.doesNotMatch(page + list, /next_lesson|teacher_private_notes|teacher_notes|\/api\/ai|SelfPractice/);
});
test('every lesson has its own address; changing tabs does not load everything again', () => {
  assert.match(read('components/Agenda.tsx'), /const go=\(href:string\)=>window\.history\.pushState/);   // v231: /agenda?verslag=… assert.match(ws, /useEffect\(\(\)=>\{setB\(null\);void load\(\)\},\[load\]\)/);
});
