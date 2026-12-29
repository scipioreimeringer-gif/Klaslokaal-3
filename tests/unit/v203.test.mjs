// v203: a topic the teacher chose always gives exercises, also when it starts above the level of the learner. No network, no database.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bankFor, pickFixed, startsAbove} from '../../lib/wordex/bank.ts';
import {TOPICS} from '../../lib/wordex/topics.ts';
import {M} from '../../lib/i18n/messages.ts';

test('the case of the owner: a beginner without words, three topics of B1 and B2', () => {
  const made = pickFixed(['en-verbprep', 'en-thirdcond', 'en-inversion'], 'A1', 10, []); assert.ok(made.length >= 7); assert.deepEqual(new Set(made.map(e => e.topic)).size, 3);
  assert.deepEqual(['en-verbprep', 'en-thirdcond', 'en-inversion', 'en-be'].map(t => startsAbove(t, 'A1')), ['B1', 'B2', 'B2', null]); assert.ok(bankFor('en-verbprep', 'A1').every(b => b.level === 'B1'), 'only the easiest level');
});
test('every topic a teacher can choose has sentences at every level, and nothing above the level when there is something easier', () => {
  for (const t of TOPICS.filter(x => x.ready && ['nl', 'pt', 'en', 'es', 'de'].includes(x.lang))) for (const l of ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']) assert.ok(bankFor(t.code, l).length > 0, `${t.code} ${l}`);
  assert.equal(startsAbove('en-present', 'A1'), null); assert.ok(bankFor('en-present', 'A1').every(b => b.level === 'A1')); assert.equal(startsAbove('en-inversion', 'C1'), null);
});
test('the note for the teacher is translated', () => { assert.equal(M['“{0}” begint op niveau {1}, je leerling staat op {2}. Je leerling krijgt de makkelijkste zinnen van dit onderwerp.']?.length, 5); });
