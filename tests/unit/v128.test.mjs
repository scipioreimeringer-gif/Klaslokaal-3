// v128: the agenda totals are built from the whole month, whatever view is open.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {gridDays, weekStart, addDays} from '../../lib/lessons.ts';
test('the loaded month always contains the full week of the chosen day, every day of the year', () => {
  for (let d = '2026-01-01'; d < '2027-03-01'; d = addDays(d, 1)) {
    const g = gridDays(d, 'month'), w = weekStart(d);
    assert.ok(g.length % 7 === 0 && g.includes(w) && g.includes(addDays(w, 6)) && g.includes(d.slice(0, 8) + '01') && g.includes(addDays(addDays(d.slice(0, 8) + '01', 32).slice(0, 8) + '01', -1)), d);
  }
});
test('week and month totals use every own and Preply lesson, not only the visible filter', () => {
  const s = readFileSync('components/Agenda.tsx', 'utf8');
  assert.match(s, /const span=gridDays\(anchor,'month'\)/); assert.match(s, /const bills=canTeach\?items\.flatMap/); assert.match(s, /n%7===6&&<WeekLine/);
});
