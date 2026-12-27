// v170: three kinds of work, four statuses, "Bijna goed", scores per topic and advice.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {nearAnswer, spellingSlip} from '../../lib/nearly.ts';
import {advice, findRow, hasEnough, kindOf, statusOf, STATUS_LABEL, topicScores, weekOf, withTopic, workRows, workTitle, wrongFirst} from '../../lib/work.ts';
import {noteHref, noteText} from '../../lib/notifications.ts';
import {hwAnswers} from '../../lib/homework.ts';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

test('almost right: the example of the owner, and small slips when the grammar is right', () => {
  const q = {type: 'make', topic: 'Vraagzinnen'}, near = (g, a, x = {}) => nearAnswer(g, [a], {...q, type: 'correct_error', ...x});
  assert.equal(near('Gaan jullie tot slot uiteten?', 'Gaan jullie tot slot uit eten?', {prompt: 'Jullie gaan tot slot uit eten?'}), 'Gaan jullie tot slot uit eten?');
  assert.equal(nearAnswer('Waar woont je vreind?', ['Waar woont je vriend?'], {type: 'translate', topic: 'Vraagzinnen'}), 'Waar woont je vriend?');
  assert.equal(nearAnswer('Omdat ik mijn telefon kwijt ben', ['Omdat ik mijn telefoon kwijt ben'], {type: 'translate', topic: 'Bijzinnen'}), 'Omdat ik mijn telefoon kwijt ben');
});
test('almost right: never for word order, another word, another form, or two slips', () => {
  const n = (g, a, topic = 'Vraagzinnen') => nearAnswer(g, [a], {type: 'translate', topic});
  assert.equal(n('Jullie gaan uit eten?', 'Gaan jullie uit eten?'), null, 'word order');
  assert.equal(n('Wat woont je vriend?', 'Waar woont je vriend?'), null, 'another word');
  assert.equal(n('Waar wonen je vriend?', 'Waar woont je vriend?'), null, 'another form');
  assert.equal(n('Hij wachte op de bus', 'Hij wachtte op de bus'), null, 'd/t in a past tense');
  assert.equal(n('Waar woont je vreind en je mooeder?', 'Waar woont je vriend en je moeder?'), null, 'two slips');
  assert.equal(n('Ik heb een grote huis', 'Ik heb een groot huis'), null);
  assert.equal(spellingSlip('man', 'men'), false);
});
test('spelling or the verb form is the topic: it stays wrong; closed questions never count as almost right', () => {
  for (const topic of ['Verleden tijd', 'Werkwoordspelling', 'Voltooid deelwoord', 'Meervoud', 'Scheidbare werkwoorden', 'Pretérito', 'Spelling']) assert.equal(nearAnswer('Waar woont je vreind?', ['Waar woont je vriend?'], {type: 'translate', topic}), null, topic);
  for (const type of ['multiple_choice', 'order', 'conjugate']) assert.equal(nearAnswer('Waar woont je vreind?', ['Waar woont je vriend?'], {type, topic: 'Vraagzinnen'}), null, type);
  assert.equal(nearAnswer('vreind', ['vriend'], {type: 'fill', topic: null}), null, 'the word itself is practised');
  assert.equal(nearAnswer('Ik heb een vreind.', ['Ik heb een vriend.'], {type: 'correct', topic: 'Lidwoorden', prompt: 'Ik heb een vreind.'}), null, 'the mistake to correct is still there');
  assert.match(read('app/api/ai/exercises/route.ts'), /near = true only when/); assert.match(read('components/Learning.tsx'), /x\.near&&isFormTopic\(o\.it\.topic\)\?\{\.\.\.x,ok:false,near:false\}/);
});

test('kinds: only what is stored; an older game is unknown, never guessed', () => {
  assert.equal(kindOf({kind: 'daily', details: null}), 'daily'); assert.equal(kindOf({kind: 'homework', details: null}), 'homework'); assert.equal(kindOf({kind: 'exercise', details: null}), 'self');
  assert.equal(kindOf({kind: 'quiz', details: {}}), 'unknown'); assert.equal(kindOf({kind: 'quiz', details: {by: 'student'}}), 'self'); assert.equal(kindOf({kind: 'quiz', details: {by: 'daily'}}), 'daily');
});
test('statuses: Concept, Verstuurd, Bezig, Gemaakt and nothing else', () => {
  assert.deepEqual(Object.values(STATUS_LABEL), ['Concept', 'Verstuurd', 'Bezig', 'Gemaakt']);
  assert.deepEqual([statusOf({published_at: null}, false, false), statusOf({published_at: 'x'}, false, false), statusOf({published_at: 'x'}, false, true), statusOf({published_at: 'x'}, true, true)], ['concept', 'sent', 'busy', 'done']);
});
test('the title is the topic; made-up names are replaced on the screen only', () => {
  assert.equal(workTitle('Huiswerk op maat', [{topic: 'Vraagzinnen'}, {topic: 'Vraagzinnen'}, {topic: 'Bijzinnen'}, {topic: 'Tijden'}]), 'Vraagzinnen · Bijzinnen');
  assert.equal(workTitle('Huiswerk op maat', null), 'Huiswerk'); assert.equal(workTitle('Mijn eigen titel', [{topic: 'X'}]), 'Mijn eigen titel');
});
const A = (id, o = {}) => ({id, student_id: 's', title: 'T' + id, instructions: '', published_at: '2026-12-20T10:00:00Z', created_at: '2026-12-20T10:00:00Z', origin: 'ai', exercises: null, ...o});
const S = (id, kind, at, score, total, details = {}, assignment_id = null) => ({id, kind, created_at: at, score, total, details, assignment_id});
test('one list: open homework first, daily exercises per week, rounds of a game together, hidden old drafts stay hidden', () => {
  const rows = workRows({busy: new Set(['2']), assignments: [A('1'), A('2'), A('3', {published_at: null}), A('4', {published_at: null, origin: 'ai_analysis'})],
    submissions: [{id: 'x', assignment_id: '1', answer: 'Interactief gemaakt: 6/12 automatisch goed.', submitted_at: '2026-12-22T10:00:00Z'}],
    sessions: [S('h', 'homework', '2026-12-22T10:00:00Z', 10, 12, {}, '1'), S('d1', 'daily', '2026-12-21T12:00:00Z', 8, 10, {day: '2026-12-21'}), S('d1b', 'daily', '2026-12-21T13:00:00Z', 1, 10, {day: '2026-12-21'}), S('d2', 'daily', '2026-12-23T12:00:00Z', 9, 10, {day: '2026-12-23'}),
      S('g0', 'match', '2026-12-23T12:10:00Z', 5, 6, {by: 'daily', day: '2026-12-23'}), S('g1', 'quiz', '2026-12-23T15:00:00Z', 5, 6, {by: 'student', day: '2026-12-23'}), S('g2', 'quiz', '2026-12-23T16:00:00Z', 6, 6, {by: 'student', day: '2026-12-23'}),
      S('o1', 'quiz', '2026-11-03T12:00:00Z', 3, 6, {}), S('o2', 'match', '2026-11-04T12:00:00Z', 4, 6, {}), S('e', 'exercise', '2026-12-10T12:00:00Z', 6, 8, {title: 'De en het'})]});
  assert.deepEqual(rows.slice(0, 2).map(r => r.status).sort(), ['busy', 'concept']); assert.ok(!rows.some(r => r.key === 'homework:4'));
  const by = k => rows.find(r => r.key === k);
  assert.deepEqual([by('homework:1').score, by('homework:1').total, by('homework:1').status], [10, 12, 'done']);
  assert.deepEqual([by('daily:2026-12-21').score, by('daily:2026-12-21').total, by('daily:2026-12-21').days.length, by('daily:2026-12-21').days[0].games.length], [17, 20, 2, 1]);
  assert.deepEqual([by('self:quiz:2026-12-23').score, by('self:quiz:2026-12-23').rounds], [11, 2]); assert.equal(by('self:e').title, 'De en het');
  assert.deepEqual([by('unknown:2026-11-02').kind, by('unknown:2026-11-02').rounds], ['unknown', 2]);
  assert.deepEqual(findRow(rows, 'daily:2026-12-23'), {key: 'daily:2026-12-21', day: '2026-12-23'}); assert.deepEqual(findRow(rows, 'game:quiz_2026-12-23'), {key: 'self:quiz:2026-12-23'}); assert.deepEqual(findRow(rows, 'homework:1'), {key: 'homework:1'}); assert.equal(findRow(rows, 'homework:zz'), null); assert.equal(findRow(rows, null), null);
  assert.equal(weekOf('2026-12-27'), '2026-12-21');
});
test('mistakes first, numbers stay; almost right is read back from the stored result', () => {
  assert.deepEqual(wrongFirst([{n: 0, verdict: 'correct'}, {n: 1, verdict: 'near'}, {n: 2, verdict: 'wrong'}, {n: 3, verdict: null}]).map(x => x.n), [2, 3, 1, 0]);
  assert.equal(hwAnswers([{prompt: 'a'}], {items: [{given: 'x', result: 'near'}]}, '')[0].result, 'near');
});

const now = Date.parse('2026-12-24T12:00:00Z'), at = (topic, result, i, correct = 'ging', days = 1) => ({created_at: new Date(now - days * 864e5 + i * 1000).toISOString(), day: '2026-12-2' + (i % 3), source: 'daily', item_kind: 'grammar', ref: 'r' + topic + i + days, vocab_id: null, topic, topic_key: null, qtype: 'fill', direction: null, prompt: topic + i + days, answer: 'x', answer2: null, correct, accepted: [], result, hint: null, explanation: null, seconds: 3});
const many = (topic, right, wrong, days) => [...Array.from({length: right}, (_, i) => at(topic, 'correct', i, 'ging', days)), ...Array.from({length: wrong}, (_, i) => at(topic, 'wrong', 50 + i, i % 2 ? 'ging' : 'kwam', days))];
test('per topic, last 14 days; advice from 5 answers and under 70%, at most two, never invented', () => {
  const goals = [{id: 'g1', code: 'vt', title: 'Verleden tijd'}];
  const t = topicScores([...many('Verleden tijd', 11, 9), ...many('Bijzinnen', 3, 3), ...many('Lidwoorden', 1, 4), ...many('Inversie', 7, 3), ...many('Er', 1, 3), ...many('Oud', 0, 9, 20)], [], goals, now), a = advice(t);
  assert.deepEqual(a.map(x => x.topic), ['Lidwoorden', 'Bijzinnen'], 'the weakest two'); assert.ok(!t.some(x => x.topic === 'Oud'), 'older than 14 days does not count');
  const vt = t.find(x => x.topic === 'Verleden tijd'); assert.deepEqual([vt.wrong, vt.answered, vt.pct, vt.goal, vt.often], [9, 20, 55, 'g1', ['kwam', 'ging']]);
  assert.equal(t.find(x => x.topic === 'Inversie').pct, 70); assert.ok(!advice(t.filter(x => x.topic === 'Inversie')).length, 'exactly 70% is no advice');
  const few = topicScores(many('Er', 0, 4), [], [], now); assert.equal(advice(few).length, 0); assert.equal(hasEnough(few), false);
  const hw = topicScores([], [S('h', 'homework', new Date(now).toISOString(), 1, 6, {items: ['near', 'wrong', 'wrong', 'wrong', 'wrong', null].map(result => ({topic: 'Vraagzinnen', result, answer: 'x'}))})], [], now)[0];
  assert.deepEqual([hw.answered, hw.wrong], [5, 4], 'homework counts; almost right is right; not judged is left out');
});
test('practise daily: at most three topics, then one has to go', () => {
  assert.deepEqual(withTopic(['a'], 'b'), ['a', 'b']); assert.equal(withTopic(['a', 'b', 'c'], 'd'), null); assert.deepEqual(withTopic(['a', 'b', 'c'], 'd', 'b'), ['a', 'c', 'd']); assert.deepEqual(withTopic(['a', 'b', 'c'], 'b'), ['a', 'b', 'c']);
});
test('notifications: the texts of the owner, each opens its own result', () => {
  const T = (kind, data) => { const [k, ...v] = noteText({kind, data}, 'Anna'); return k.replace(/\{(\d)\}/g, (_, i) => v[i]); };
  assert.equal(T('daily_done', {score: 8, total: 10}), 'Anna heeft de dagelijkse oefeningen gemaakt: 8 van 10 goed.');
  assert.equal(T('homework_done', {title: 'Vraagzinnen', score: 10, total: 12}), 'Anna heeft je huiswerk gemaakt: Vraagzinnen, 10 van 12 goed.');
  assert.equal(T('practice_done', {title: 'de en het', score: 6, total: 8}), 'Anna heeft zelf extra geoefend: de en het, 6 van 8 goed.');
  assert.equal(noteHref({kind: 'daily_done', student_id: 's', ref_id: 'x', data: {day: '2026-12-23'}}), '/leerlingen?student=s&tab=huiswerk&werk=daily%3A2026-12-23');
  assert.match(noteHref({kind: 'homework_done', student_id: 's', ref_id: 'a1', data: {}}), /werk=homework%3Aa1$/); assert.match(noteHref({kind: 'practice_done', student_id: 's', ref_id: 'p1', data: {game: 'quiz', day: '2026-12-23'}}), /werk=game%3Aquiz_2026-12-23$/);
});
test('old names are gone from the screen; no floating AI button; no AI for scores, advice or notifications', () => {
  const files = ['app', 'components'].flatMap(d => readdirSync(new URL('../../' + d, import.meta.url), {recursive: true}).filter(f => /\.tsx$/.test(f)).map(f => d + '/' + f));
  for (const f of files) assert.doesNotMatch(read(f), /t\(['"][^'"]*(Extra huiswerk|Zelf extra huiswerk geven|Huiswerk op maat|gepubliceerd huiswerk|Publiceer)/, f);
  assert.doesNotMatch(read('components/Assistant.tsx') + read('app/style.css'), /assistant-fab/);
  for (const f of ['lib/work.ts', 'lib/nearly.ts', 'components/TopicAdvice.tsx', 'components/BellWork.tsx', 'components/Bell.tsx']) assert.doesNotMatch(read(f), /\/api\/ai|authedPost/, f);
});
