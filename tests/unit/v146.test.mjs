// v146: agenda on a phone — the "Toevoegen" menu stays on the screen; the month shows a price per lesson and per day.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {fmtTiny} from '../../lib/billing.ts';
const read = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
test('short amounts: whole, no spaces, one currency for DOL and USD', () => {
  assert.equal(fmtTiny({USD: 4920}, 'nl-NL'), '$49'); assert.equal(fmtTiny({EUR: 2500, USD: 1560}, 'nl-NL'), '€25 +$16');
  assert.equal(fmtTiny({DOL: 1000, USD: 1000}, 'nl-NL'), '$20'); assert.equal(fmtTiny({}), '—');
});
test('the menu opens to the right of the left edge; amounts are no longer hidden on a phone', () => {
  const css = read('app/style.css');
  assert.match(css, /\.add-menu \.add-cal-menu\{left:0;right:auto/);
  assert.doesNotMatch(css, /\.agenda-grid\.month \.ag-money,[^{}]*\{display:none\}/); assert.doesNotMatch(css, /@media\(max-width:640px\)\{\.agenda-grid\.month \.ai-price\{display:none\}\}/);
});
