// v247: one list of times — the trial lessons page shows and edits the availability, not a week of its own.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
test('the trial lessons page reads teacher_availability and opens the same form as the agenda', () => {
  const ui = readFileSync('components/WebsiteBookings.tsx', 'utf8'), agenda = readFileSync('components/Agenda.tsx', 'utf8');
  assert.match(ui, /from\('teacher_availability'\)/); assert.match(ui, /<AvailabilityForm /); assert.doesNotMatch(ui, /set\('week'/); assert.doesNotMatch(ui, /set\('timezone'/);
  assert.match(agenda, /<AvailabilityForm /); assert.doesNotMatch(agenda, /function AvailabilityForm/);
});
