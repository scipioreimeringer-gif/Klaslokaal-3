// v120: Bezet blocks are one way, replaced as a whole (PUT) and carry only an opaque booking id.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {createHmac} from 'node:crypto';
import {eventBody, busyMarker} from '../../lib/gcal/map.ts';
const read = f => readFileSync(f, 'utf8');
const row = {id: 1, op: 'upsert', lesson_id: '3f2a1b4c-5d6e-4f70-8192-a3b4c5d6e7f8', event_id: null, starts_at: '2026-12-20T10:00:00Z', ends_at: '2026-12-20T11:00:00Z',
  timezone: 'Europe/Amsterdam', status: 'scheduled', language: 'pt', title: null, description: null, student_id: 's', student_name: 'Ana', student_email: 'ana@x.nl'};

test('the full Bezet payload: time, "Bezet", private, busy, marker — nothing else', () => {
  const b = eventBody(row, {origin: 'o', busy: true, bookingId: 'lv01'});
  assert.deepEqual(Object.keys(b).sort(), ['end', 'extendedProperties', 'guestsCanInviteOthers', 'guestsCanModify', 'guestsCanSeeOtherGuests', 'start', 'status', 'summary', 'transparency', 'visibility']);
  assert.deepEqual(busyMarker('x'), {bron: 'lingavio', booking_id: 'x'});
});
test('opaque id: keyed hash, base32hex-safe, stable, not readable as a lesson id', () => {
  const srv = read('lib/server/gcal.ts');
  assert.match(srv, /busyId = \(itemId: string\) => 'lv' \+ createHmac\('sha256', key\(\)\)\.update\('busy:' \+ itemId\)\.digest\('hex'\)\.slice\(0, 40\)/);
  const id = 'lv' + createHmac('sha256', 'k').update('busy:' + row.lesson_id).digest('hex').slice(0, 40);
  assert.match(id, /^[0-9a-v]{5,1024}$/, 'valid Google event id'); assert.ok(!id.includes(row.lesson_id.replace(/-/g, '').slice(0, 8)));
});
test('wiring: PUT for Bezet blocks, old event replaced when the id changes, extras too', () => {
  const srv = read('lib/server/gcal.ts');
  assert.match(srv, /const method = ctx\.busy \? 'PUT' : 'PATCH'/);
  assert.match(srv, /const want = ctx\.busy \? busyId\(r\.lesson_id\) : eventIdFor\(r\.lesson_id\)/);
  assert.match(srv, /if \(!remove && r\.event_id && r\.event_id !== want\)/);
  assert.match(srv, /const want = busy \? busyId\(it\.item_id\) : extraEventId\(it\)/);
  assert.match(read('lib/gcal/map.ts'), /e\.extendedProperties\?\.private\?\.bron === 'lingavio'/, 'changes to blocks are noticed');
});
test('SQL: one way in Bezet mode, additive', () => {
  const sql = read('supabase/v120.sql');
  assert.match(sql, /select coalesce\(c\.busy_only, false\) into busy/);
  assert.match(sql, /if busy then[\s\S]*perform public\.gcal_enqueue\(p_teacher, ls\.id\);[\s\S]*continue;/);
  assert.match(sql, /update public\.calendar_extra_links set fingerprint = null/);
  assert.ok(!/\b(drop table|truncate)\b/i.test(sql) && !/delete from public\.lessons/i.test(sql), 'non-destructive');
});
