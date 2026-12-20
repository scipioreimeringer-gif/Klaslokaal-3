// v132: busy times between two separated Google accounts — only start and end, time zones, no loops, small permissions.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {blockBody, blockDiff, busyTimes, dayStart, ownBusyTimes} from '../../lib/gcal/times.ts';
const read = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const r = (a, b) => ({start: `2027-01-${a}:00Z`, end: `2027-01-${b}:00Z`});

test('what goes to the Preply account is exactly this, whatever comes in', () => {
  const b = blockBody({...r('11T12:00', '11T12:50'), title: 'Ana', summary: 'Ana', id: 'x', description: 'y'});
  assert.deepEqual(b, {summary: 'Busy', status: 'confirmed', transparency: 'opaque', start: {dateTime: '2027-01-11T12:00:00.000Z'}, end: {dateTime: '2027-01-11T12:50:00.000Z'}});
});
test('busy times: overlap counts once, adjoining lessons stay separate, nothing longer than a day', () => {
  const x = busyTimes([r('11T12:00', '11T12:50'), r('11T12:50', '11T13:40'), r('11T12:00', '11T12:50'), r('12T10:00', '12T11:00'), r('12T10:30', '12T12:00'), r('14T00:00', '16T06:00'), r('11T15:00', '11T15:00')]);
  assert.deepEqual(x.map(e => [e.start.slice(8, 16), e.end.slice(8, 16)]), [['11T12:00', '11T12:50'], ['11T12:50', '11T13:40'], ['12T10:00', '12T12:00'], ['14T00:00', '15T00:00'], ['15T00:00', '16T00:00'], ['16T00:00', '16T06:00']]);
  assert.equal(new Set(x.map(e => e.id)).size, x.length);
});
test('midnight in a time zone, also on the day the clock changes', () => {
  assert.equal(new Date(dayStart('2027-01-11', 'America/Sao_Paulo')).toISOString(), '2027-01-11T03:00:00.000Z');
  assert.equal(new Date(dayStart('2027-03-28', 'Europe/Amsterdam')).toISOString(), '2027-03-27T23:00:00.000Z');
  assert.equal(new Date(dayStart('2027-03-29', 'Europe/Amsterdam')).toISOString(), '2027-03-28T22:00:00.000Z');
});
test('own appointments: Lingavio events, free, cancelled and declined ones do not count; no title comes out', () => {
  const at = {start: {dateTime: '2027-01-11T12:00:00Z'}, end: {dateTime: '2027-01-11T13:00:00Z'}};
  const out = ownBusyTimes([{id: 'a', summary: 'Geheim', ...at}, {id: 'b', status: 'cancelled', ...at}, {id: 'c', transparency: 'transparent', ...at}, {id: 'd', extendedProperties: {private: {teachy: '1'}}, ...at},
    {id: 'e', extendedProperties: {private: {bron: 'lingavio'}}, ...at}, {id: 'f', attendees: [{self: true, responseStatus: 'declined'}], ...at}], 'UTC', id => 'h' + id);
  assert.deepEqual(out, [{id: 'ha:0', start: '2027-01-11T12:00:00.000Z', end: '2027-01-11T13:00:00.000Z'}]);
});
test('the diff repairs, removes and leaves equal blocks alone', () => {
  const w = {id: 'a', ...r('11T12:00', '11T12:50')}, good = {id: 'a', summary: 'Busy', start: {dateTime: '2027-01-11T13:00:00+01:00'}, end: {dateTime: '2027-01-11T13:50:00+01:00'}};
  assert.deepEqual(blockDiff([w], [good]), {write: [], remove: []});
  for (const bad of [{...good, summary: 'Ana'}, {...good, description: 'x'}, {...good, location: 'x'}, {...good, transparency: 'transparent'}, {...good, status: 'cancelled'}]) assert.equal(blockDiff([w], [bad]).write.length, 1);
  assert.deepEqual(blockDiff([], [good, {id: 'z', status: 'cancelled'}]), {write: [], remove: ['a']});
});
test('the Preply account: small permissions, titles only after a choice, every write to the business account is guarded', () => {
  const s = read('lib/server/shield.ts');
  assert.match(s, /SHIELD_SCOPES = \[S \+ 'calendarlist\.readonly', S \+ 'freebusy', S \+ 'app\.created'\]/);
  assert.equal((s.match(/blockBody\(w\)/g) || []).length, 2); assert.ok(!/console\./.test(s));
  for (const p of ['app/api/calendar/[action]/route.ts', 'lib/server/booking.ts']) assert.ok(!/\bsyncTeacher\(/.test(read(p)), p + ' uses the guarded version');
  const ui = read('components/PreplyShield.tsx'); assert.match(ui, /\[names,setNames\]=useState\(false\)/); assert.ok(!/refresh_|token_enc/.test(ui));
});
