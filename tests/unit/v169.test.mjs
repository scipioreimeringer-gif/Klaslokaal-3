// v169: a livelier agenda: coloured head with today's date, faces on lessons, brighter money bars.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const read = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
test('the head holds title, actions and filters; the calendar page is decoration only', () => {
  const a = read('components/Agenda.tsx'), head = a.slice(a.indexOf('className="agenda-hero"'), a.indexOf('className="agenda-bar"'));
  assert.match(head, /className="ah-page" aria-hidden/); assert.match(head, /agenda-filters/); assert.match(head, /Beschikbaarheid instellen/);
});
test('faces only on lessons outside the month view, and not in the seven narrow columns', () => {
  assert.match(read('components/Agenda.tsx'), /face=view!=='month'&&!blk&&\(i\.kind!=='personal'\|\|pre\)/);
  assert.match(read('app/style.css'), /min-width:901px\)\{\.agenda-grid\.week \.ai-face\{display:none\}/);
});
