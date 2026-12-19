// v119: Google Calendar "alleen als Bezet" — no names, descriptions, links or guests go to Google; cleanup of old events.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {eventBody, toApply, relevant, BUSY_TEXT} from '../../lib/gcal/map.ts';
import {extraEventBody, extraFingerprint} from '../../lib/gcal/items.ts';
const read = f => readFileSync(f, 'utf8');
const L = '3f2a1b4c-5d6e-4f70-8192-a3b4c5d6e7f8', S = '11111111-2222-4333-8444-555555555555';
const row = {id: 1, op: 'upsert', lesson_id: L, event_id: null, starts_at: '2026-12-20T10:00:00Z', ends_at: '2026-12-20T11:00:00Z', timezone: 'Europe/Amsterdam',
  status: 'scheduled', language: 'pt', title: 'Eigen titel Ana', description: 'Notitie over Ana', student_id: S, student_name: 'Ana Souza', student_email: 'ana@x.nl'};

test('busy: a lesson goes to Google only as "Bezet" — nothing personal anywhere in the event', () => {
  const b = eventBody(row, {origin: 'https://lingavio.com', attendees: [{email: 'ana@x.nl'}], busy: true, bookingId: 'lvabc'});
  const all = JSON.stringify(b);
  for (const secret of ['Ana', 'Souza', 'ana@x.nl', 'Notitie', 'klaslokaal', S, L, 'Portugees', 'teachy']) assert.ok(!all.includes(secret), 'not in the event: ' + secret);
  assert.equal(b.summary, BUSY_TEXT); assert.ok(!('description' in b) && !('attendees' in b) && !('location' in b), 'PUT: left-out fields are removed');
  assert.equal(b.transparency, 'opaque', 'counts as busy');
  assert.deepEqual(b.extendedProperties.private, {bron: 'lingavio', booking_id: 'lvabc'}, 'v120: only the source tag and an opaque booking id');
  assert.ok(relevant({id: 'lvabc', status: 'confirmed', extendedProperties: b.extendedProperties}), 'a changed block is still noticed (and restored)');
  assert.equal(b.start.dateTime, '2026-12-20T10:00:00.000Z');
});
test('without busy the old behaviour stays (names for the own calendar)', () => {
  const b = eventBody({...row, title: null, description: null}, {origin: 'x'});
  assert.match(b.summary, /Ana Souza/);
});
test('busy: lessons I follow and personal appointments only show "Bezet"; switching rewrites them (fingerprint)', () => {
  const it = {kind: 'personal', item_id: L, starts_at: '2026-12-20T10:00:00Z', ends_at: '2026-12-20T11:00:00Z', title: 'Tandarts'};
  const learn = {kind: 'learn', item_id: L, starts_at: '2026-12-20T10:00:00Z', ends_at: '2026-12-20T11:00:00Z', teacher_name: 'Esther', language: 'pt'};
  for (const x of [it, learn]) { const j = JSON.stringify(extraEventBody(x, 'https://lingavio.com', true, 'lvx')); assert.ok(!/Tandarts|Esther|klaslokaal|Portugees|personal|learn|teachy/.test(j) && !j.includes(L)); assert.match(j, /"summary":"Bezet"/); }
  assert.notEqual(extraFingerprint(it, 'o', true), extraFingerprint(it, 'o', false));
  assert.match(JSON.stringify(extraEventBody(it, 'o')), /Tandarts/, 'normal mode unchanged');
});
test('wiring: SQL, server, route and panel', () => {
  const sql = read('supabase/v119.sql');
  assert.match(sql, /add column if not exists busy_only boolean not null default false/);
  assert.match(sql, /function public\.gcal_set_busy_only/); assert.match(sql, /'busy_only', c\.busy_only/);
  assert.ok(!/\b(drop table|delete from|truncate)\b/i.test(sql), 'non-destructive');
  const srv = read('lib/server/gcal.ts');
  assert.match(srv, /eventBody\(r, \{origin, attendees, busy: !!ctx\.busy, bookingId: id\}\)/);
  assert.match(srv, /const invite = ctx\.invite && !ctx\.busy/, 'busy never invites guests');
  assert.match(srv, /pushExtras\(db, token, ctx\.calendar_id, origin, !!ctx\.busy_only\)/);
  assert.match(srv, /for \(const marker of \['teachy=1', 'bron=lingavio'\]\)/, 'cleanup only touches Lingavio events');
  assert.match(srv, /c\.owner && c\.id !== ctx\.calendar_id/, 'v123: never calendars of others; the chosen one is cleaned separately (tests/db/v123)');
  const route = read('app/api/calendar/[action]/route.ts');
  assert.match(route, /action === 'busy'/); assert.match(route, /action === 'cleanup'/); assert.match(route, /gcal_set_busy_only/);
  const ui = read('components/GoogleCalendar.tsx');
  assert.match(ui, /Alleen als “Bezet” \(zonder namen\)/); assert.match(ui, /busy:!st\.shield/, 'new connections start privacy-friendly; v132: full lessons only next to a separate Preply account');
  assert.match(ui, /calendarApi<\{removed:number;failed:number;left\?:number\}>\('cleanup'/); assert.match(ui, /if\(!confirm\(t\('Oude Lingavio-afspraken/);
});
