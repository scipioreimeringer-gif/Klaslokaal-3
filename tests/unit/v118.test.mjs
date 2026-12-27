import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {normCur, convert, fmtMoney, dayValue} from '../../lib/billing.ts';
const read = f => readFileSync(f, 'utf8');
test('typed currencies become ISO codes: DOL/$ → USD, € → EUR, R$ → BRL', () => {
  assert.equal(normCur('DOL'), 'USD'); assert.equal(normCur(' dol '), 'USD'); assert.equal(normCur('$'), 'USD'); assert.equal(normCur('€'), 'EUR'); assert.equal(normCur('R$'), 'BRL'); assert.equal(normCur('CHF'), 'CHF');
  assert.ok(!fmtMoney({DOL: 5000}, 'nl-NL').includes('DOL'), 'shown as dollars');
  assert.equal(fmtMoney({DOL: 5000, USD: 1000}, 'nl-NL'), fmtMoney({USD: 6000}, 'nl-NL'), 'DOL and USD are one currency');
});
test('one total in euro or dollar (ECB rates per 1 EUR); a missing rate gives no guess', () => {
  const rates = {USD: 1.25, BRL: 6};
  assert.equal(convert({EUR: 2500, DOL: 5000}, 'EUR', rates), 6500); // 25 + 50/1.25
  assert.equal(convert({EUR: 2500, USD: 5000}, 'USD', rates), 8125); // 25*1.25 + 50
  assert.equal(convert({XYZ: 100}, 'EUR', rates), null);
  const v = dayValue([{id: 'a', student_id: 's', starts_at: '2026-01-01T10:00:00Z', ends_at: '2026-01-01T11:00:00Z', status: 'completed', price_cents: 5000, currency: 'DOL'}], Date.parse('2026-02-01'));
  assert.deepEqual(v.earned, {USD: 5000});
});
test('amounts in the agenda, earnings and payments can be clicked to convert; rates from a cached server route', () => {
  assert.match(read('components/Agenda.tsx'), /<MoneyAmount className=\{'ag-money'/);
  assert.match(read('components/Payments.tsx'), /<Amount lines=\{s\.received\}\/>[\s\S]*<CurrencySwitch\/>/);   // v168: one button changes all amounts
  assert.match(read('components/MoneyAmount.tsx'), /e\.stopPropagation\(\)/);
  const r = read('app/api/fx/route.ts'); assert.match(r, /revalidate = 21600/); assert.ok(!/supabase|student/i.test(r), 'no user data involved');
});
test('lesson popup: a recording without an analysis links to making one', () => {
  assert.match(read('components/Agenda.tsx'), /links\.recordings\?<Link href=\{base\+'analyses'\}>\{t\('Lesanalyse maken'\)\}<\/Link>/);
});
