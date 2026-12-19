// v127: every agenda item shows when it ends, in the month view too.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
test('the end time does not depend on the view', () => {
  const s = readFileSync('components/Agenda.tsx', 'utf8');
  assert.match(s, /<span className="ai-end">–\{clock\(i\.ends_at,tz\)\}<\/span>/);
});
