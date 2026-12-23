// v142: a price typed the Dutch way; the student never gets the price form.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {priceCents} from '../../lib/pricing.ts';
test('price: comma or point, zero is allowed, nonsense is not', () => {
  assert.deepEqual(['27,50', '45', '0', '12.5'].map(priceCents), [2750, 4500, 0, 1250]);
  assert.deepEqual(['', 'abc', '-5', '1000000'].map(priceCents), [null, null, null, null]);
});
test('the price is on the student page and in the lesson details of the teacher only', () => {
  const read = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
  assert.equal(read('app/leerlingen/page.tsx').match(/<StudentPrice /g).length, 2); assert.match(read('components/Payments.tsx'), /\{mode==='teacher'&&<LessonPrice /);
});
