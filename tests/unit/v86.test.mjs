// v86: AI package A — second-chance feedback, names out of AI prompts, AI reliability from teacher decisions, mistake trends.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {maskAnswers, hintFor, SECOND_CHANCE} from '../../lib/feedback.ts';
import {pseudonymizer} from '../../lib/pseudonym.ts';
import {aiReliability} from '../../lib/analysis/quality.ts';
import {errorTrend} from '../../lib/errorTrend.ts';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => readFileSync(path.join(root, f), 'utf8');

test('second chance: the hint never shows the answer; only closed questions get it', () => {
  assert.equal(maskAnswers('Je zegt: naar het park. De richting komt met naar.', ['naar']), 'Je zegt: … het park. De richting komt met ….');
  assert.equal(maskAnswers('Naar huis!', ['naar']), '… huis!');
  assert.equal(maskAnswers('naarmate', ['naar']), 'naarmate', 'only whole words');
  assert.equal(hintFor({explain: 'Voor ik gebruik je de vorm ga.', answers: ['ga']}), 'Voor ik gebruik je de vorm ….');
  assert.equal(hintFor({explain: 'ga', answers: ['ga']}), '', 'nothing useful left → empty');
  assert.ok(SECOND_CHANCE.has('mc') && SECOND_CHANCE.has('fill') && !SECOND_CHANCE.has('write') && !SECOND_CHANCE.has('flash'));
  const c = read('components/DailyPractice.tsx');
  assert.match(c, /answer\(true, withHint\(\), false(, \{text(: o)?\})?\)/, 'right only with the hint: score yes, but it comes back (practice = false)');
  assert.match(c, /record\(q, practiceOk, ok, \{text: x\.text \?\? given, how: x\.how\}\)/); // v106: + first/second attempt for the log
});

test('names never go to the AI: replaced before the call, restored in the answer', () => {
  const p = pseudonymizer(['Lisa Test', 'Scip']);
  const hidden = p.hide('DOCENT: Goed zo Lisa! LEERLING: Dank je, Scip. Lisa Test heeft een test gedaan.');
  assert.doesNotMatch(hidden, /Lisa|Scip/);
  assert.match(hidden, /een test gedaan/, 'ordinary lowercase words stay');
  assert.deepEqual(p.show({errors: [{original: hidden}]}), {errors: [{original: 'DOCENT: Goed zo Lisa! LEERLING: Dank je, Scip. Lisa Test heeft een test gedaan.'}]});
  assert.equal(pseudonymizer([]).active, false);
  assert.match(read('lib/server/ai.ts'), /user: ps\.hide\(user\)/);
  assert.match(read('lib/server/analysisRunner.ts'), /log, names\}/);
  for (const f of ['app/api/ai/exercises/route.ts', 'app/api/daily/prepare/route.ts', 'app/api/memory/route.ts', 'app/api/practice/check/route.ts']) assert.match(read(f), /names: \[student\.name\]/, f);
});

test('AI reliability comes from teacher decisions only (no AI call); old reports without decisions are ignored', () => {
  const e = (status, o = {}) => ({kind: 'error', later: false, status, certainty: 'certain', type: 'preposition', ...o});
  const r = aiReliability([
    {errors: [e('approved'), e('approved'), e('approved', {edited: true}), e('rejected'), e('pending'), e('approved', {type: 'article', certainty: 'uncertain'})]},
    {categories: [{examples: []}]}, // pre-v51 report: no decisions
    null,
  ]);
  assert.equal(r.reports, 1); assert.equal(r.decided, 5); assert.equal(r.pending, 1);
  assert.equal(r.correctPct, 80); assert.equal(r.rejectedPct, 20); assert.equal(r.editedPct, 20);
  assert.deepEqual(r.byType.map(x => [x.type, x.n, x.pct]), [['preposition', 4, 75]]);
});

test('mistake trend per lesson: gone, less, still', () => {
  const days = ['2026-11-01', '2026-11-08', '2026-11-15', '2026-11-22', '2026-11-29', '2026-12-06'];
  assert.equal(errorTrend(['2026-11-01', '2026-11-08', '2026-11-15'], days), 'gone');
  assert.equal(errorTrend(['2026-11-01', '2026-11-08', '2026-11-15', '2026-12-06'], days), 'less');
  assert.equal(errorTrend(['2026-11-29', '2026-12-06', '2026-11-22'], days), 'still');
  assert.equal(errorTrend(['2026-11-29'], days.slice(4)), null, 'too few lessons');
});
