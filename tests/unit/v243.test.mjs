// v243: homework is made of the fixed sentences of the daily exercises; the task shows the day it was handed in; answers that are right
// as well are no longer wrong. Three sentences come from the homework of 23 December; everything else is made up.
import test from 'node:test';
import assert from 'node:assert/strict';
import {laterRight, otherClause, fairItem} from '../../lib/homework/fair.ts';
import {isFormTopic, nearAnswer} from '../../lib/nearly.ts';
import {answerText, dailyHomework, dailyItem, dailySet, isRight, packAnswer, pickDaily, unpackAnswer, usedIn} from '../../lib/homework/daily.ts';
import {bankFor, exerciseOf, toExercise} from '../../lib/wordex/bank.ts';
import {TOPICS} from '../../lib/wordex/topics.ts';
import {badgeCount, filterTasks, isOverdue, sortTasks, teacherTasks} from '../../lib/tasks.ts';
import {checkText} from '../../lib/answers.ts';

const Q = (type, prompt, answer, x = {}) => ({type, prompt, options: [], answer, accept: [], explanation: '', ...x});
const Q2 = Q('correct_error', 'Zet om in een vraagzin: Jullie gaan tot slot uit eten.', 'Gaan jullie tot slot uit eten?', {topic: 'Vraagzinnen en inversie'});
const Q9 = Q('correct_error', 'Dan ik klik twee keer op een woord en ik krijg de Engelse vertaling.', 'Dan klik ik twee keer op een woord en krijg ik de Engelse vertaling.', {topic: 'Hoofdzin: werkwoord op plaats 2'});

test('v243: the wrong marks of 23 December', () => {
  for (const type of ['correct_error', 'make_sentence', 'translate']) for (const topic of ['Vraagzinnen en inversie', 'Hoofdzin: werkwoord op plaats 2', null]) {
    assert.equal(laterRight({...Q2, type, topic}, 'Gaan jullie tot slot uiteten?', 'nl'), 'near', type + topic);
    assert.equal(laterRight({...Q9, type, topic}, 'Dan klik ik twee keep op een woord en ik krijg de Engelse vertaling.', 'nl'), 'near');
    assert.equal(laterRight({...Q9, type, topic}, 'Dan klik ik twee keer op een woord en ik krijg de Engelse vertaling.', 'nl'), 'correct');
    assert.equal(laterRight({...Q9, type, topic}, 'Dan ik klik twee keer op een woord en krijg ik de Engelse vertaling.', 'nl'), null, 'the mistake itself stays wrong');
    assert.equal(laterRight({...Q2, type, topic}, 'Jullie gaan tot slot uit eten?', 'nl'), null);
  }
  assert.equal(laterRight(Q9, Q9.prompt, 'nl'), null, 'nothing corrected');
  assert.equal(laterRight(Q('reading', 'Wat gebeurt er?', 'Dan krijgt hij de vertaling.'), 'Dan krijgt hij de vertaling', 'nl'), null, 'a question about a text is for the teacher');
});

test('v243: after "en" the person may stand in front again, only in Dutch and German and only after inversion', () => {
  assert.deepEqual(otherClause('Morgen ga ik naar huis en kook ik soep.', 'nl'), ['Morgen ga ik naar huis en ik kook soep.']);
  assert.deepEqual(otherClause('Heute gehe ich nach Hause und koche ich Suppe.', 'de'), ['Heute gehe ich nach Hause und ich koche Suppe.']);
  for (const [s, l] of [['Ik ga naar huis en kook soep.', 'nl'], ['Ik ga naar huis en morgen kook ik soep.', 'nl'], ['Ga ik naar huis en kook ik soep?', 'nl'], ['Als ik thuis ben, kook ik soep.', 'nl'], ['Then I go home and cook soup.', 'en'], ['Depois eu vou para casa e faço sopa.', 'pt'], ['Dan koop ik brood en kaas.', 'nl']]) assert.deepEqual(otherClause(s, l), [], s);
  const f = fairItem(Q9, 'nl'); assert.equal(checkText('Dan klik ik twee keer op een woord en ik krijg de Engelse vertaling.', [f.answer, ...f.accept]), 'correct'); assert.deepEqual(Q9.accept, []);
});

test('v243: almost right: the order of words is not a form of the verb, and one stray letter', () => {
  for (const x of ['Hoofdzin: werkwoord op plaats 2', 'Werkwoord achteraan in de bijzin', 'Verb position', 'Verbzweitstellung', 'Posição do verbo', 'Place du verbe']) assert.equal(isFormTopic(x), false, x);
  for (const x of ['Scheidbare werkwoorden', 'Werkwoorden: tegenwoordige tijd', 'Verb tenses', 'Meervoud']) assert.equal(isFormTopic(x), true, x);
  const near = (p, a, g) => nearAnswer(g, [a], {type: 'correct_error', topic: 'Woordvolgorde', prompt: p});
  assert.ok(near('Dan ik loop twee keer.', 'Dan loop ik twee keer.', 'Dan loop ik twee keep.'));
  for (const [p, a, g] of [['Dan ik loop twee keer.', 'Dan loop ik twee keer.', 'Dan loopt ik twee keer.'], ['Hoje eles falam muito com eu.', 'Hoje eles falam muito comigo.', 'Hoje eles falas muito comigo.'], ['Dan ik loop.', 'Dan loop ik.', 'Dan liep ik.']]) assert.equal(near(p, a, g), null, g);
});

test('v243: every topic in six languages gives homework, and every right answer is right', () => {
  for (const x of TOPICS.filter(t => t.ready)) {
    const list = pickDaily({topics: [x.code], level: x.level, count: 10, seed: 's'}); assert.ok(list.length >= 3, x.code + ' ' + list.length);
    assert.equal(new Set(list.map(e => e.variant)).size, list.length);
  }
  for (const x of TOPICS.filter(t => t.ready)) for (const e of bankFor(x.code, 'C2').map(toExercise)) {
    for (const a of e.answers) assert.ok(isRight(e, packAnswer(a)), e.variant + ' ' + a);
    for (const o of e.options.filter(o => !e.answers.some(a => a[0] === o))) assert.equal(isRight(e, o), false, e.variant + ' ' + o);
    assert.equal(isRight(e, '—') || isRight(e, ''), false); assert.deepEqual(exerciseOf(e.variant), e); assert.ok(!answerText(e).includes('___'), e.variant);
  }
});

test('v243: which sentences', () => {
  const first = pickDaily({topics: ['nl-inversion', 'nl-ask'], level: 'A1', count: 10, seed: 'a'});
  assert.deepEqual([first.length, first.filter(e => e.topic === 'nl-inversion').length], [10, 5], 'evenly spread'); assert.equal(first.slice(0, 5).every(e => e.topic === 'nl-inversion'), true, 'one topic after the other');
  const used = pickDaily({topics: ['nl-article'], level: 'A1', count: 5, seed: 'a'}).map(e => e.variant), next = pickDaily({topics: ['nl-article'], level: 'A1', count: 5, seed: 'a', used}); assert.ok(next.every(e => !used.includes(e.variant)), 'not the same again');
  assert.equal(pickDaily({topics: ['nl-ask'], level: 'A1', count: 5, seed: 'a', used: bankFor('nl-ask', 'C2').map(b => 'vast-' + b.nr)}).length, 5, 'everything was used: they come back');
  assert.equal(pickDaily({topics: ['nl-ask'], level: 'A1', count: 1, seed: 'a', not: bankFor('nl-ask', 'C2').map(b => 'vast-' + b.nr)}).length, 0);
  for (const l of ['nl', 'pt', 'en', 'es', 'de', 'fr']) for (const x of TOPICS.filter(t => t.lang === l && t.ready && t.level === 'A1')) { const b = bankFor(x.code, 'A1'); for (const e of pickDaily({topics: [x.code], level: 'A1', count: 15, seed: l})) assert.ok(b.some(y => 'vast-' + y.nr === e.variant), 'not above the level'); }
});

test('v243: the stored homework works like all homework', () => {
  const list = pickDaily({topics: ['nl-separable', 'nl-article'], level: 'A2', count: 6, seed: 'x'}), set = dailyHomework(list, 'nl', 'A2', k => k.toUpperCase());
  assert.equal(set.title, 'SCHEIDBARE WERKWOORDEN · DE OF HET'); assert.deepEqual(set.sections.map(s => s.start), [0, 3]);
  assert.deepEqual(dailySet(set.items).map(e => e.variant), list.map(e => e.variant)); assert.deepEqual(usedIn([set, null, {items: [{prompt: 'x'}]}]), list.map(e => e.variant));
  assert.ok(set.items.every(i => i.prompt.includes('___') && i.answer && i.topic)); assert.ok(set.items[0].answer.includes(' … ')); assert.deepEqual(unpackAnswer(set.items[0].answer).length, 2);
  assert.equal(dailySet([...set.items, Q2]), null, 'typed or made by the AI: the old screen'); assert.equal(dailySet([]), null); assert.equal(dailySet([{...set.items[0], wx: 'vast-0'}]), null);
  assert.equal(dailyItem(list[0], 0).type, 'fill_in');
});

test('v243: the task says when the homework was handed in, not a deadline of our own', () => {
  const NOW = Date.parse('2026-12-30T12:00:00Z'), tz = 'America/Sao_Paulo', mk = (id, at) => ({id, assignment_id: 'a' + id, title: 'Inversie', student_id: 's', submitted_at: at, feedback_published_at: null});
  const l = teacherTasks({students: [{id: 's', name: 'Leerling'}], upcomingLessons: [{student_id: 's', starts_at: '2026-12-31T10:00:00Z', status: 'scheduled'}], submissions: [mk('new', '2026-12-30T09:00:00Z'), mk('old', '2026-12-23T06:24:00Z')], failedReports: []}, NOW, tz), old = l.find(x => x.key === 'review:old');
  assert.deepEqual([old.due, old.made, old.priority, isOverdue(old, NOW)], [null, '2026-12-23T06:24:00Z', 'high', false]);
  assert.deepEqual(sortTasks(l).map(x => x.key), ['review:old', 'review:new']); assert.equal(filterTasks(l, 'week', NOW, tz).length, 2); assert.equal(badgeCount(l, NOW, tz), 1, 'the bell: only what waits longer than two days');
});
