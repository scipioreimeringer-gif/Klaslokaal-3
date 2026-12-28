// v202: Apple Calendar reads the own lessons through a private link. No network, no database.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {feedFile, icsFile} from '../../lib/gcal/items.ts';
const read = f => readFileSync(f, 'utf8'), now = new Date('2026-12-27T10:00:00Z');
const items = [{kind: 'teach', item_id: 'aaaa1111-0000-4000-8000-000000000001', starts_at: '2026-12-29T09:00:00+00:00', ends_at: '2026-12-29T10:00:00+00:00', language: null, curriculum_subject: 'nl', student_id: 's1', student_name: 'Valerie & Lars, thuis; é'.repeat(3)},
  {kind: 'learn', item_id: 'aaaa1111-0000-4000-8000-000000000002', starts_at: '2026-12-30T09:00:00+01:00', ends_at: '2026-12-30T09:30:00+01:00', language: 'pt', student_id: 's2', teacher_name: 'Esther'}];
test('v202: without names only the time and the language, whatever the database sends', () => {
  const f = feedFile(items, 'https://x.test', false, now);
  assert.doesNotMatch(f, /Valerie|Esther|klaslokaal|DESCRIPTION|URL:|s1|s2/); assert.match(f, /SUMMARY:Les Nederlands \(Lingavio\)/); assert.match(f, /SUMMARY:Les Portugees \(Lingavio\)/);
  assert.match(f, /DTSTART:20261229T090000Z\r\n/); assert.match(f, /DTSTART:20261230T080000Z\r\n/, 'the right moment, whatever the time zone');
});
test('v202: one valid calendar: every event complete, one id per lesson, lines folded', () => {
  const f = feedFile(items, 'https://x.test', true, now), n = r => (f.match(r) || []).length;
  assert.ok(f.startsWith('BEGIN:VCALENDAR\r\n') && f.endsWith('END:VCALENDAR\r\n')); assert.equal(n(/BEGIN:VCALENDAR/g), 1); assert.equal(n(/BEGIN:VEVENT/g), 2); assert.equal(n(/END:VEVENT/g), 2); assert.equal(new Set(f.match(/UID:.*/g)).size, 2);
  const flat = f.replace(/\r\n /g, ''); assert.ok(flat.includes('Valerie & Lars\\, thuis\\; é')); assert.match(flat, /URL:https:\/\/x\.test\/klaslokaal\/live\?student=s2&lesson=aaaa1111-0000-4000-8000-000000000002&als=leerling/);
  assert.ok(f.split('\r\n').every(l => l.length <= 75 && !l.includes('\n'))); assert.match(feedFile([], 'https://x.test', false, now), /BEGIN:VCALENDAR[\s\S]*END:VCALENDAR/, 'no lessons = an empty calendar, not an error');
  assert.match(icsFile(items[1], 'https://x.test', now), /^BEGIN:VCALENDAR\r\n[\s\S]*DESCRIPTION:[\s\S]*END:VEVENT\r\nEND:VCALENDAR\r\n$/, 'one lesson as a file works as before');
});
test('v202: names are off by default, the code never goes into a log and only a real code reaches the database', () => {
  const r = read('app/api/calendar/feed/[token]/route.ts'), c = read('components/AppleCalendar.tsx');
  assert.match(c, /const r=await set\(true,false\)/); assert.doesNotMatch(r, /console\./); assert.ok(r.indexOf('[0-9a-f]{64}') < r.indexOf(".rpc('calendar_feed'"));
  assert.match(c, /if\(!f\)return null/, 'before v202.sql the agenda looks as before'); assert.match(read('lib/legal/privacy.ts'), /reads nothing from your Apple calendar/);
});
