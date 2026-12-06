// v107: lessons ↔ learning lines ↔ exercises. One deterministic link (lib/curriculum/link.ts) from mistake categories
// and memory patterns to ONE learning-line topic, used by the lesson analysis, homework, the daily challenge, the
// lesson-topic recommendations and the learning profile (covered / practised / official kept apart). All six languages.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {CURRICULUM} from '../../lib/curriculum/registry.ts';
import {linkTopic, keysFor, KEY_MAP} from '../../lib/curriculum/link.ts';
import {learningProfile} from '../../lib/curriculum/profile.ts';
import {recommendTopics, topicInfo} from '../../lib/curriculum/topics.ts';
import {parseUtterances, mergeChunks, homeworkCategories, categoryKey} from '../../lib/analysis/core.ts';
import {lessonMaterial} from '../../lib/analysis/material.ts';
import {mergeReport} from '../../lib/memory/merge.ts';
import {nextNewTopic, reviewOrNew, toQuestion} from '../../lib/dailyAi.ts';
const root = path.resolve(import.meta.dirname, '../..');
const read = f => readFileSync(path.join(root, f), 'utf8');

/** The learning line of a language as stored goals (id = code), with statuses for this student. */
const line = (subject, status = {}, hidden = []) => CURRICULUM.filter(t => t.subject === subject).map((t, i) => ({id: t.code, code: t.code, level: t.level === '-' ? 'A1' : t.level, sort: i, status: status[t.code] || 'not_started', hidden: hidden.includes(t.code), title: t.titles.nl}));
const link = (key, subject, level, status, extra) => linkTopic(key, line(subject, status, extra?.hidden), {level, ...extra})?.code || null;

test('link: Brazilian Portuguese — "Nós faz o jantar" (conjugation) → present tense being learned', () => {
  assert.equal(link('conjugation', 'pt', 'A1', {'ptbr-a1-05': 'in_progress'}), 'ptbr-a1-05');
  assert.equal(link('conjugation', 'pt', 'A1', {'ptbr-a1-06': 'in_progress'}), 'ptbr-a1-06', 'the topic being learned wins (irregular verbs)');
  assert.equal(link('conjugation', 'pt', 'A1', {}), 'ptbr-a1-05', 'nothing started: the first fitting topic of the line');
  assert.equal(link('ser_estar', 'pt', 'A2', {}), 'ptbr-a1-03');
  assert.equal(link('gender', 'pt', 'A1', {}), 'ptbr-a1-08');
  assert.equal(link('past_tense', 'pt', 'A2', {'ptbr-a2-01': 'in_progress'}), 'ptbr-a2-01');
});
test('link: Dutch, English, Spanish, French, German — typical mistakes land on the right topic', () => {
  assert.equal(link('auxiliary', 'nl', 'A2', {'nt2-a2-01': 'in_progress'}), 'nt2-a2-01', 'Ik heb naar school gegaan → perfectum');
  assert.equal(link('inversion', 'nl', 'A2', {'nt2-a1-07': 'mastered'}), 'nt2-a1-07', 'Gisteren ik ging → main clause word order');
  assert.equal(link('subordinate_clause', 'nl', 'A2', {'nt2-a2-04': 'in_progress'}), 'nt2-a2-04');
  assert.equal(link('conjugation', 'en', 'A1', {}), 'en-a1-02', 'She go to work → present simple third person');
  assert.equal(link('articles', 'en', 'A1', {}), 'en-a1-04');
  assert.equal(link('ser_estar', 'es', 'A1', {}), 'es-a1-04', 'Soy cansado → ser/estar');
  assert.equal(link('gender', 'es', 'A1', {}), 'es-a1-05');
  assert.equal(link('auxiliary', 'fr', 'A2', {}), 'fr-a2-01', "J'ai allé → passé composé with avoir and être");
  assert.equal(link('auxiliary', 'fr', 'A2', {'fr-a1-16': 'covered'}), 'fr-a1-16', 'the passé composé topic the teacher is working on wins');
  assert.equal(link('auxiliary', 'de', 'A2', {}), 'de-a2-01', 'Ich habe gegangen → Perfekt with haben and sein');
  assert.equal(link('auxiliary', 'nl', 'B1', {'nt2-dl-03': 'in_progress'}), 'nt2-a2-01', 'a concrete topic beats an ongoing line');
  assert.equal(link('articles', 'nl', 'B1', {'nt2-dl-01': 'in_progress'}), 'nt2-dl-01', 'an ongoing line the teacher uses beats an untouched topic');
  assert.equal(link('word_order', 'de', 'A1', {}), 'de-a1-10');
  assert.equal(link('separable_verbs', 'de', 'A1', {}), 'de-a1-11');
});
test('link: never far above the level, never hidden, never a vague category', () => {
  assert.equal(link('subjunctive', 'pt', 'A1', {}), null, 'B1 grammar for an A1 learner stays "later"');
  assert.equal(link('subjunctive', 'pt', 'A1', {'ptbr-b1-01': 'in_progress'}), 'ptbr-b1-01', 'unless the teacher put it on the line');
  assert.ok(!['ptbr-a1-05', 'ptbr-a1-06'].includes(link('conjugation', 'pt', 'A1', {}, {hidden: ['ptbr-a1-05', 'ptbr-a1-06']})), 'hidden topics are skipped');
  assert.equal(link('word_choice', 'nl', 'B1', {}), null);
  assert.equal(link('x_iets_onbekends', 'nl', 'B1', {}), null);
  assert.equal(link(null, 'nl', 'B1', {}), null);
  assert.equal(linkTopic('conjugation', [{id: 'own', code: null, level: 'A1'}], {level: 'A1'}), null, 'own topics without a code are never guessed');
  assert.deepEqual(keysFor('conjugation').slice(0, 2), ['conjugation', 'present_tense']);
  for (const [k, v] of Object.entries(KEY_MAP)) assert.ok(v.length, k);
  const today = new Set(['ptbr-a1-06']);
  assert.equal(linkTopic('conjugation', line('pt', {'ptbr-a1-05': 'in_progress'}), {level: 'A1', today})?.code, 'ptbr-a1-06', "today's lesson topic first");
  const a = link('conjugation', 'nl', 'B1', {'nt2-a1-03': 'mastered', 'nt2-a1-04': 'mastered'}), b = link('conjugation', 'nl', 'B1', {'nt2-a1-03': 'mastered', 'nt2-a1-04': 'mastered'});
  assert.equal(a, b, 'deterministic');
});

/* --------- the chain per language: transcript → analysis → link → memory → profile → recommendation --------- */
const CASES = [
  {subject: 'pt', level: 'A1', status: {'ptbr-a1-05': 'in_progress'}, teacher: 'O que vocês fazem à noite?', student: 'Nós faz o jantar juntos.', wrong: 'Nós faz', fixed: 'Nós fazemos', cat: 'Werkwoordsvervoeging', want: 'ptbr-a1-05'},
  {subject: 'nl', level: 'A2', status: {'nt2-a2-01': 'in_progress'}, teacher: 'Wat heb je gisteren gedaan?', student: 'Ik heb naar school gegaan.', wrong: 'heb naar school gegaan', fixed: 'ben naar school gegaan', cat: 'Hebben of zijn', want: 'nt2-a2-01'},
  {subject: 'en', level: 'A1', status: {'en-a1-02': 'in_progress'}, teacher: 'What does your sister do?', student: 'She work in a shop.', wrong: 'She work', fixed: 'She works', cat: 'Conjugation', want: 'en-a1-02'},
  {subject: 'es', level: 'A1', status: {'es-a1-04': 'in_progress'}, teacher: '¿Cómo estás hoy?', student: 'Soy muy cansado hoy.', wrong: 'Soy muy cansado', fixed: 'Estoy muy cansado', cat: 'Ser of estar', want: 'es-a1-04'},
  {subject: 'fr', level: 'A2', status: {'fr-a2-01': 'in_progress'}, teacher: "Qu'est-ce que tu as fait hier ?", student: "J'ai allé au cinéma.", wrong: "J'ai allé", fixed: 'Je suis allé', cat: 'Hulpwerkwoord', want: 'fr-a2-01'},
  {subject: 'de', level: 'A2', status: {'de-a2-01': 'in_progress'}, teacher: 'Was hast du gestern gemacht?', student: 'Ich habe nach Hause gegangen.', wrong: 'habe nach Hause gegangen', fixed: 'bin nach Hause gegangen', cat: 'Hulpwerkwoord haben/sein', want: 'de-a2-01'},
];
for (const c of CASES) test(`chain (${c.subject}): lesson mistake → learning-line topic → homework, memory, profile, advice`, () => {
  const transcript = `[00:10] DOCENT: ${c.teacher}\n[00:15] LEERLING: ${c.student}\n[00:20] DOCENT: Zeg eens fout: ${c.student}`;
  const utts = parseUtterances(transcript);
  const goals = line(c.subject, c.status);
  const topics = goals.map(g => ({id: g.id, title: g.title, level: g.level, status: g.status === 'review' ? 'in_progress' : g.status, code: g.code}));
  const raw = {errors: [
    {utterance_id: 'u2', original: c.wrong, corrected: c.fixed, category: c.cat, topic_id: null, kind: 'error', certainty: 'certain', type: 'conjugation', why: ''},
    // the teacher's deliberately wrong example sentence is never a student mistake
    {utterance_id: 'u3', original: c.wrong, corrected: c.fixed, category: c.cat, topic_id: null, kind: 'error', certainty: 'certain', type: 'conjugation', why: ''},
  ], covered: [], positives: [], new_words: []};
  const m = mergeChunks([raw], utts, {topics, studentLevel: c.level, todayTopicIds: [], history: []});
  assert.equal(m.errors.length, 1, 'only the student line counts');
  assert.equal(m.dropped, 1);
  assert.equal(m.errors[0].topic_id, c.want, 'linked to the learning-line topic');
  const cat = m.categories.find(x => x.count > 0);
  assert.deepEqual(cat.topic_ids, [c.want]);
  assert.equal(cat.relevance, 'known', 'a topic being learned → known material');
  assert.equal(homeworkCategories(m.categories).length, 1, 'so it may get homework');
  // the published report feeds the memory; the memory pattern links back to the same topic in the profile
  const doc = {errors: m.errors.map(e => ({...e, status: 'approved'})), covered: [{label: c.cat}], source_quality: 'good', speakers_separated: true};
  const mem = mergeReport([], doc, {analysis_id: 'a1', lesson_date: '2026-12-01'}).changed;
  assert.ok(mem.some(p => p.kind === 'error'));
  const items = [{item_key: 'gr:tp:' + c.want, correct_count: 2, wrong_count: 4, last_practiced_at: '2026-12-04T10:00:00Z'}];
  const prof = learningProfile(goals, mem, items, {level: c.level, now: Date.parse('2026-12-06')});
  const p = prof.get(c.want);
  assert.ok(p, 'profile entry for the linked topic');
  assert.equal(p.errors.length, 1, 'mistake from the lesson');
  assert.equal(p.practised.answers, 6); assert.equal(p.practised.pct, 33); assert.equal(p.practised.enough, true);
  assert.equal(p.advice, 'error', 'advice: recent mistakes on a topic being learned');
  assert.equal(goals.find(g => g.id === c.want).status, c.status[c.want], 'the official status is never changed');
  // homework material carries the category key, so the homework block finds the same topic
  const mat = lessonMaterial([{version: 2, categories: m.categories.map(x => ({...x, examples: x.examples})), report: {covered: []}, vocabulary: []}]);
  assert.equal(mat.errors[0].key, categoryKey(c.cat).key);
  assert.equal(linkTopic(mat.errors[0].key, goals.filter(g => g.status !== 'not_started'), {level: c.level})?.code, c.want, 'homework (taught topics only) links to the same topic');
  assert.ok(topicInfo(c.want).target, 'grounding title in the target language');
});

test('recommendTopics: a mistake key marks the linked topic in every language (also where keys differ)', () => {
  const g = line('en', {'en-a1-02': 'covered'}).map(x => ({...x, updated_at: '2026-11-01'}));
  const r = recommendTopics(g, {level: 'A1', errorKeys: new Set(['conjugation']), now: Date.parse('2026-12-06')});
  assert.equal(r[0].id, 'en-a1-02'); assert.equal(r[0].reason, 'error');
  const before = recommendTopics(g, {level: 'A1', errorKeys: new Set(), now: Date.parse('2026-12-06')});
  assert.equal(before.find(x => x.id === 'en-a1-02').reason, 'in_progress');
});

test('learning profile: covered, practised and official stay apart; low practice → advice only', () => {
  const goals = line('nl', {'nt2-a1-07': 'mastered', 'nt2-a2-01': 'in_progress'});
  const mem = [{kind: 'topic', key: 'inversion', label: 'Inversie', lessons_seen: 0, clean_lessons: 2, last_seen: '2026-11-20', last_clean: '2026-11-20'},
    {kind: 'error', key: 'auxiliary', label: 'Hebben/zijn', lessons_seen: 2, clean_lessons: 0, last_seen: '2026-11-27', last_clean: null},
    {kind: 'error', key: 'past_tense', label: 'Verleden tijd', lessons_seen: 1, clean_lessons: 0, last_seen: '2026-11-27', last_clean: null, hidden: true}];
  const items = [{item_key: 'gr:tp:nt2-a1-07', correct_count: 2, wrong_count: 5}, {item_key: 'gr:tp:nt2-a1-03', correct_count: 1, wrong_count: 0}, {item_key: 'gr:tp:onbekend', correct_count: 3, wrong_count: 3}];
  const p = learningProfile(goals, mem, items, {level: 'A2', now: Date.parse('2026-12-06')});
  assert.deepEqual(p.get('nt2-a1-07').covered, {lessons: 2, last: '2026-11-20'});
  assert.equal(p.get('nt2-a1-07').practised.pct, 29);
  assert.ok(['review', 'repeat', 'error'].includes(p.get('nt2-a1-07').advice), 'mastered but practice keeps going wrong → advice');
  assert.equal(p.get('nt2-a2-01').errors[0].label, 'Hebben/zijn');
  assert.equal(p.get('nt2-a1-03').practised.enough, false, 'one answer = too little data to judge');
  assert.equal([...p.values()].flatMap(x => x.errors).some(e => e.label === 'Verleden tijd'), false, 'hidden memory points stay hidden');
});

test('daily: ~10% slot alternates review and ONE new topic whose prior knowledge is there', () => {
  const g = line('pt', {'ptbr-a1-01': 'mastered', 'ptbr-a1-02': 'in_progress'});
  assert.equal(nextNewTopic(g, 'A1').code, 'ptbr-a1-03');
  assert.equal(nextNewTopic(line('pt'), 'A1'), null, 'nothing started → no new material forced');
  const done = Object.fromEntries(CURRICULUM.filter(t => t.subject === 'pt' && (t.level === 'A1' || t.level === '-')).map(t => [t.code, 'mastered']));
  assert.equal(nextNewTopic(line('pt', done), 'A1'), null, 'everything at the level done → none above the level');
  assert.deepEqual(reviewOrNew('R', 'N', '2026-12-07'), {target: 'N', isNew: true});
  assert.deepEqual(reviewOrNew('R', 'N', '2026-12-06'), {target: 'R', isNew: false});
  assert.deepEqual(reviewOrNew(null, 'N', '2026-12-06'), {target: 'N', isNew: true});
  assert.deepEqual(reviewOrNew('R', null, '2026-12-07'), {target: 'R', isNew: false});
  assert.deepEqual(reviewOrNew(null, null, '2026-12-07'), {target: null, isNew: false});
});

test('daily: a mistake question counts for its learning-line topic (practice → profile → next targets)', () => {
  const row = {id: 'q1', topic: 'Werkwoordsvervoeging', topic_key: 'conjugation', source: 'error', payload: {kind: 'fill', prompt: 'Eles ___ (fazer) o almoço.', instruction: 'x', options: [], answer: 'fazem', accept: [], explanation: 'x', example: '', qv: 4, cue: 'fazer', link: 'ptbr-a1-05'}};
  assert.equal(toQuestion(row, 0, 'pt').ref, 'gr:tp:ptbr-a1-05');
  assert.equal(toQuestion({...row, payload: {...row.payload, link: undefined}}, 0, 'pt').ref, 'gr:tp:conjugation', 'older bank questions keep their key');
});

test('wiring: analysis, homework, daily and the learning path use the one link', () => {
  const core = read('lib/analysis/core.ts'), runner = read('lib/server/analysisRunner.ts'), hw = read('app/api/ai/exercises/route.ts'), daily = read('app/api/daily/prepare/route.ts'), lp = read('components/LearningPath.tsx');
  assert.match(core, /linkTopic\(categoryKey\(e\.category\)\.key, linkable/);
  assert.match(runner, /code: t\.code \|\| null/);
  assert.match(hw, /linkTopic\(key, taught/); assert.match(hw, /Learning-line topic \$\{info\.code\}/); assert.match(hw, /map\(weakLabel\)/);
  assert.match(daily, /learning_line_topic/); assert.match(daily, /link: lk\.code \|\| lk\.id/); assert.match(daily, /nextNewTopic\(goals, level\)/);
  assert.match(lp, /learningProfile\(/); assert.match(lp, /like\('item_key','gr:tp:%'\)/);
  // privacy / cost: no transcript in homework or daily prompts; only teacher sees mistakes and advice in the learning path
  assert.doesNotMatch(hw, /select\([^)]*transcript/); assert.doesNotMatch(daily, /select\([^)]*transcript/);
  assert.match(lp, /teacher&&pr\?\.errors/); assert.match(lp, /teacher&&pr\?\.advice/);
  const msgs = read('lib/i18n/messages.ts');
  for (const k of ['geoefend: {0} antwoorden, {1}% goed', 'nog weinig gegevens', 'Aanbeveling', 'Aanbeveling op basis van lessen en oefenresultaten. Alleen jij stelt de status vast.']) assert.ok(msgs.includes(JSON.stringify(k) + ':'), k);
});
