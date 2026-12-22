// v138: lesson, day, week and month share one currency choice.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const read = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
test('every amount in the agenda uses the one shared choice', () => {
  const a = read('components/Agenda.tsx'), m = read('components/MoneyAmount.tsx'), p = read('components/PeriodMoney.tsx');
  assert.equal((a.match(/<AgendaMoney inside/g) || []).length, 2, 'own and Preply lessons'); assert.match(a, /<AgendaMoney className=\{'ag-money'/); assert.ok(!/<MoneyAmount/.test(a));
  assert.match(p, /onClick=\{nextView\}/); assert.ok(!/localStorage|useState/.test(p), 'the bars keep no choice of their own');
  assert.match(m, /e\.stopPropagation\(\); e\.preventDefault\(\); nextView\(\)/, 'a click on the price does not open the lesson');
});
