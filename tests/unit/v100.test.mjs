// v100: one grammar-curriculum register for six languages (A0 entry phase → C2), titles in six explanation languages,
// examples in the target language, existing NT2/Portuguese ids untouched, older en/es/fr/de goals mapped.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {CURRICULUM, BY_CODE, EXPLAIN, LEGACY, STAGES} from '../../lib/curriculum/registry.ts';
import {NT2} from '../../lib/curriculum/nt2.ts';
import {PTBR} from '../../lib/curriculum/ptbr.ts';
import {topicInfo, visibleGoals, goalTitle, isStaged, recommendTopics} from '../../lib/curriculum/topics.ts';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => readFileSync(path.join(root, f), 'utf8');
const per = (s, l) => CURRICULUM.filter(t => t.subject === s && t.level === l).length;

test('six learning lines, A1–C2, unique stable codes, every title in six explanation languages, examples present', () => {
  for (const s of ['nl', 'pt', 'en', 'es', 'fr', 'de']) for (const l of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']) assert.ok(per(s, l) > 0, s + ' ' + l);
  assert.equal(new Set(CURRICULUM.map(t => t.code)).size, CURRICULUM.length);
  for (const t of CURRICULUM) {
    for (const l of EXPLAIN) assert.ok(t.titles[l] && t.titles[l].length > 2, `${t.code} title ${l}`);
    assert.ok(isStaged(t.code, t.subject), t.code);
    assert.ok(STAGES.includes(t.stage), t.code);
    if (t.added) assert.ok(t.ex.length && !/\|/.test(t.ex[0]), t.code + ' example');
  }
  assert.deepEqual(['en', 'es', 'fr', 'de'].map(s => CURRICULUM.filter(t => t.subject === s).length), [89, 86, 85, 85]);
});

test('existing NT2 and Portuguese topics keep code, title and stage; only new topics are added', () => {
  for (const t of NT2) { const c = BY_CODE.get(t.code); assert.equal(c.titles.nl, t.title); assert.equal(c.stage, t.stage); assert.equal(c.added, false); }
  for (const t of PTBR) { const c = BY_CODE.get(t.code); assert.equal(c.titles.nl, t.title); assert.equal(c.titles.pt, t.pt); }
  const nlNew = CURRICULUM.filter(t => t.subject === 'nl' && t.added), ptNew = CURRICULUM.filter(t => t.subject === 'pt' && t.added);
  assert.equal(nlNew.length, 19); assert.equal(ptNew.length, 13);
  for (const t of [...nlNew, ...ptNew]) assert.ok(!NT2.some(o => o.code === t.code) && !PTBR.some(o => o.code === t.code), t.code + ' must be a new code');
  // no duplicate grammar topics inside one language (same Dutch title)
  for (const s of ['nl', 'pt', 'en', 'es', 'fr', 'de']) { const ti = CURRICULUM.filter(t => t.subject === s && t.level !== '-').map(t => t.titles.nl.toLowerCase()); assert.equal(new Set(ti).size, ti.length, s); }
});

test('titles follow the explanation language; teacher renames win; own topics keep their title', () => {
  const g = {code: 'de-a2-05', title: 'Wisselvoorzetsels (plaats en richting)'};
  assert.equal(goalTitle(g, null, 'en'), 'Two-way prepositions (place and direction)');
  assert.equal(goalTitle(g, null, 'pt'), 'Preposições de duplo regime (lugar e direção)');
  assert.equal(goalTitle(g, null, 'nl'), g.title);
  assert.equal(goalTitle(g, 'Mijn naam', 'en'), 'Mijn naam');
  assert.equal(goalTitle({code: null, title: 'Eigen'}, null, 'fr'), 'Eigen');
  assert.equal(goalTitle({code: 'nt2-a1-05', title: 'Lidwoorden: de, het, een'}, null, 'es'), 'Artículos: de, het, een');
  assert.equal(topicInfo('ptbr-a1-03').pt, 'Ser e estar');
  assert.equal(topicInfo('es-b1-15').target, 'Ser/estar con adjetivos de significado variable');
  assert.equal(topicInfo('es-b1-15').ex[0], 'Es listo; está listo.');
});

test('visible goals: structured line per language; older en/es/fr/de goals covered by a new topic are hidden, others stay', () => {
  const goals = [{code: 'en-a1-02'}, {code: 'en-A1-gr-2'}, {code: 'en-A0-ws-1'}, {code: null}, {code: 'es-a1-02'}];
  assert.deepEqual(visibleGoals(goals, 'en').map(g => g.code), ['en-a1-02', 'en-A0-ws-1', null]);
  assert.deepEqual(visibleGoals([{code: 'en-A1-gr-2'}, {code: null}], 'en').length, 2, 'migration not run → nothing changes');
  assert.deepEqual(visibleGoals([{code: 'nt2-a1-01'}, {code: 'nl-A1-gr-1'}, {code: null}], 'nl').map(g => g.code), ['nt2-a1-01', null], 'Dutch as before');
  assert.ok(!isStaged('en-A1-gr-2', 'en') && isStaged('en-c2-12', 'en') && !isStaged('en-c2-12', 'de'));
  for (const [o, ns] of LEGACY) { assert.match(o, /^(en|es|fr|de)-[ABC][0-2]-/); for (const n of ns) assert.ok(BY_CODE.get(n)?.subject === o.slice(0, 2), o + ' → ' + n); }
});

test('recommendations reach C2 and never change a status', () => {
  const ts = [{id: 'a', code: 'en-c2-01', level: 'C2', sort: 1, status: 'not_started'}, {id: 'b', code: 'en-c1-01', level: 'C1', sort: 1, status: 'mastered'}];
  const r = recommendTopics(ts, {level: 'C2'});
  assert.ok(r.some(x => x.id === 'a' && x.reason === 'next'));
  assert.equal(ts[0].status, 'not_started');
});

test('learning path, AI explanation, migration and analysis wiring', () => {
  const lp = read('components/LearningPath.tsx');
  assert.match(lp, /STAGES\.map/); assert.match(lp, /isStaged\(/); assert.match(lp, /<TopicExplain /); assert.match(lp, /useExplainLang\(subject,student\.id\)/);
  assert.match(lp, /Overige doelen/);
  const api = read('app/api/ai/topic-explain/route.ts');
  assert.match(api, /topic_explanations/); assert.match(api, /enforceLimit/); assert.match(api, /studentAccess/);
  assert.doesNotMatch(api, /student_goal_progress/, 'the explanation never touches mastery');
  const te = read('components/TopicExplain.tsx');
  assert.match(te, /onClick=\{\(\) => void load\(\)\}/, 'AI only on an explicit click');
  const sqlText = read('supabase/v100.sql');
  assert.doesNotMatch(sqlText, /\b(drop table|delete from|truncate)\b/i);
  assert.match(sqlText, /on conflict \(student_id, goal_id\) do nothing/);
  assert.match(sqlText, /where public\.curriculum_goals\.owner_teacher is null/);
  assert.match(read('lib/server/analysisRunner.ts'), /visibleGoals\(goals, subject\)/);
});

test('topic explanation: fully in the explanation language, never without examples', () => {
  const r = readFileSync(path.join(root, 'app/api/ai/topic-explain/route.ts'), 'utf8');
  assert.match(r, /Every word outside the example sentences must be \$\{explainIn\}/);
  assert.match(r, /attempt < 2 && \(!result \|\| result\.examples\.length < 2\)/, 'one retry when examples are missing');
  assert.match(r, /t\.ex\.map\(sentence => \(\{sentence, translation: ''\}\)\)/, 'fallback to curriculum examples');
  const c = readFileSync(path.join(root, 'components/TopicExplain.tsx'), 'utf8');
  assert.match(c, /withEx\(c\.data\.body as Body\)/, 'cached explanations without examples get the fallback too');
});
