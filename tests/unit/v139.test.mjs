// v139: a verb form stored with its persons is graded on the form alone; the dashboard counts like the agenda.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {bareForm, ownConjugations} from '../../lib/practice.ts'; import {checkText} from '../../lib/answers.ts';
import {earnings, withTariff} from '../../lib/billing.ts';
const read = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
test('only the verb form is left', () => {
  for (const [a, b] of [['eles/elas/vocês pretendem', 'pretendem'], ['ele/ela/você pretende', 'pretende'], ['eu pretendo', 'pretendo'], ['nós pretendemos', 'pretendemos'], ['ele / ela / a gente fala', 'fala'], ['vocês: falam', 'falam'], ['eles/elas (vocês) falam', 'falam'],
    ['falam (vocês)', 'falam'], ['hij/zij/het loopt', 'loopt'], ['jij of je loopt', 'loopt'], ['wij liepen', 'liepen'], ['ik bel op', 'bel op'], ['pretendem', 'pretendem'], ['eet', 'eet'], ['uit', 'uit'], ['zijn', 'zijn'], ['elaboram', 'elaboram'], ['wenst', 'wenst'], ['bel op', 'bel op']]) assert.equal(bareForm(a), b, a);
});
test('every person of a verb: the plain form is right, with the person too, a wrong form stays wrong', () => {
  const V = {pt: ['pretender', ['eu pretendo', 'tu pretendes', 'ele/ela/você pretende', 'nós pretendemos', 'vós pretendeis', 'eles/elas/vocês pretendem'], {eu: 'pretendo', 'ele/ela': 'pretende', 'nós': 'pretendemos', 'eles/elas': 'pretendem'}],
    nl: ['kunnen', ['ik kan', 'jij/je kunt/kan', 'hij/zij/het kan', 'wij/we kunnen', 'jullie kunnen', 'zij/ze kunnen'], {ik: 'kan', jij: 'kunt', 'hij/zij': 'kan', wij: 'kunnen', jullie: 'kunnen', zij: 'kunnen'}]};
  for (const [lang, [term, conj_present, want]] of Object.entries(V)) { const seen = new Set();
    for (let s = 1; s < 300; s++) for (const it of ownConjugations([{id: 'v', term, translation: 'x', grammar: {pos: 'verb', conj_present}}], lang, 'A1', 1, s)) {
      const p = it.conj.person; seen.add(p); const ok = x => checkText(bareForm(x), it.answers.map(bareForm));
      assert.equal(ok(want[p]), 'correct', p); assert.equal(ok(p.split('/')[0] + ' ' + want[p]), 'correct', p); assert.equal(ok('fout'), 'wrong'); }
    assert.deepEqual([...seen].sort(), Object.keys(want).sort()); }
});
test('a lesson at the standard price counts on the dashboard, exactly as in the agenda', () => {
  const now = new Date(2026, 11, 22, 18).getTime(), at = h => new Date(2026, 11, 21, h).toISOString();
  const l = [{id: 'a', student_id: 's', starts_at: at(16), ends_at: at(17), status: 'completed', price_cents: null, currency: null}];
  assert.deepEqual(earnings(l, now).week, {}); assert.deepEqual(earnings(withTariff(l, {s: {price_cents: 5000, currency: 'USD'}}), now).week, {USD: 5000});
  assert.match(read('components/Earnings.tsx'), /withTariff\(r\.error/); assert.match(read('components/Payments.tsx'), /lessons:withTariff\(x\.lessons,tr\)/);
  assert.match(read('components/TeacherOverview.tsx'), /eq\('kind','preply'\)/);
});
