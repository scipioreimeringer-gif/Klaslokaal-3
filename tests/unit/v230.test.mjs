// v230: the teacher's page of a learner: planned lessons, and settings, filters and figures behind one button. Nothing disappears.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isForKid} from '../../lib/family.ts';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const page = read('app/leerlingen/page.tsx'), ws = read('components/StudentData.tsx'), words = read('components/Learning.tsx'), plan = read('components/PlannedLessons.tsx'), line = read('components/LearningPath.tsx');

test('planned lessons on Home and all of them under Lessen, only for the teacher', () => {
  assert.match(page, /planned=\{all=><PlannedLessons /); assert.match(ws, /viewer==='teacher'&&<>\{planned\?\.\(false\)\}/); assert.match(ws, /tab==='lessen'&&viewer==='teacher'&&!card&&planned\?\.\(true\)/);
  assert.match(plan, /\.eq\('status','scheduled'\)\.gte\('ends_at',from\)/, 'no cancelled and no past lessons');
  assert.match(plan, /href=\{lessonHref\(first\)\}/, 'moving and cancelling stay in the agenda');
});
test('a lesson with a brother or sister counts for both, a lesson for one child only for that child', () => {
  const kid = (id, name) => ({id, name, teacher_id: 't', email: 'ouder@voorbeeld.test', curriculum_subject: 'nl'}), rows = [kid('a', 'Lars'), kid('b', 'Valerie')];
  assert.equal(isForKid({student_id: 'a'}, 'b', rows), true); assert.equal(isForKid({student_id: 'a', only_student: 'a'}, 'b', rows), false);
});
test('Les plannen opens the form for this learner', () => {
  assert.match(plan, /\/agenda\?nieuw=1&leerling=/); assert.match(read('app/agenda/page.tsx'), /useQueryParam\('leerling'\)/); assert.match(read('components/Agenda.tsx'), /initial\?\.student_id\|\|who\|\|relations\[0\]/);
});
test('language, price, packages and managing are behind Instellingen; the invitation stays in sight until the learner is linked', () => {
  const setup = page.slice(page.indexOf('id="student-setup"'), page.indexOf('sibFor===current.id&&<SiblingForm'));
  for (const x of ['<LanguageBar ', '<StudentPrice ', '<StudentPackages ', 'danger-zone', 'hardDelete(current)', 'unlink(current)', 'current.email']) assert.ok(setup.includes(x), x);
  assert.match(page, /\{!current\.user_id&&inviteButton\}/); assert.match(setup, /!!current\.user_id&&inviteButton/);
});
test('the word list first: adding, filters and settings behind a button; what waits for the teacher stays visible', () => {
  for (const x of ['add', 'filter', 'setup']) assert.ok(words.includes(`flip('${x}')`), x);
  assert.match(words, /<Suggestions quiet=\{panel!=='setup'\}/); assert.match(read('components/VocabApproval.tsx'), /if \(quiet && !rows\.length && !msg\) return null;/);
  assert.match(words, /\{teacher&&nTodo>0&&/); assert.match(words, /nFx>0&&/, 'a filter that is on is always shown');
  assert.match(words, /\(!teacher\|\|panel==='filter'\)/, 'the list of the learner is unchanged');
});
test('the learning line: filters and choices behind one button, active filters are counted', () => {
  assert.match(line, /teacher&&tools&&<div className="vt-panel">\{levels\}/); assert.match(line, /const nFx=\[fLevel!=='all',fSkill!=='all',showHidden\]/); assert.match(line, /\{!teacher&&levels\}/);
});
