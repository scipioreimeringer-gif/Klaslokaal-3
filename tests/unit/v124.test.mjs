// v124: which events come from the Preply calendar into Lingavio, and which lessons overlap them.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {importEvents, preplyClashes} from '../../lib/gcal/import.ts';
import {dragInfo} from '../../lib/agenda.ts';
const at = (h, m = 0) => ({dateTime: new Date(Date.UTC(2027, 0, 5, h, m)).toISOString(), timeZone: 'America/Sao_Paulo'});

test('only time and title; no all-day, free, cancelled, too long or own Lingavio events', () => {
  const out = importEvents([
    {id: 'a', summary: ' Maria S. ', description: 'https://preply.com/secret', attendees: [{email: 'm@x.nl'}], start: at(10), end: at(11)},
    {id: 'b', start: at(12), end: at(13)},
    {id: 'c', status: 'cancelled'}, {id: 'd', transparency: 'transparent', start: at(1), end: at(2)}, {id: 'e', start: {date: '2027-01-05'}, end: {date: '2027-01-06'}},
    {id: 'f', start: at(1), end: {dateTime: '2027-01-08T00:00:00Z'}}, {id: 'g', start: at(3), end: at(3)},
    {id: 'h', start: at(1), end: at(2), extendedProperties: {private: {bron: 'lingavio'}}}, {id: 'i', start: at(1), end: at(2), extendedProperties: {private: {teachy: '1'}}}]);
  assert.deepEqual(out.map(x => x.id), ['a', 'b']);
  assert.deepEqual(out[0], {id: 'a', title: 'Maria S.', start: at(10).dateTime, end: at(11).dateTime, tz: 'America/Sao_Paulo'});
  assert.equal(out[1].title, 'Preply'); assert.ok(!/secret|m@x/.test(JSON.stringify(out)));
});
test('overlap with a Lingavio lesson is found; touching, cancelled and past ones are not', () => {
  const l = (id, a, b, status = 'scheduled') => ({key: id, kind: 'teach', starts_at: at(a).dateTime, ends_at: at(b).dateTime, lesson: {status}});
  const p = {key: 'p', kind: 'personal', starts_at: at(10).dateTime, ends_at: at(11).dateTime, event: {kind: 'preply', timezone: 'UTC'}};
  const items = [p, l('x', 10, 12), l('y', 11, 12), l('z', 10, 11, 'cancelled')];
  assert.deepEqual(preplyClashes(items, Date.UTC(2027, 0, 1)).map(i => i.key), ['x']);
  assert.equal(preplyClashes(items, Date.UTC(2027, 1, 1)).length, 0);
  assert.equal(dragInfo(p, 0, 'UTC', iso => String(iso).slice(0, 10)), false, 'a Preply lesson cannot be moved in Lingavio');
});
test('the import never writes to Google and the SQL stays additive', () => {
  const srv = readFileSync('lib/server/gcalImport.ts', 'utf8'), sql = readFileSync('supabase/v124.sql', 'utf8');
  assert.ok(!/method:|'(POST|PUT|PATCH|DELETE)'/.test(srv));
  assert.ok(!/\b(drop table|drop column|truncate)\b|delete from public\.lessons/i.test(sql));
  assert.match(sql, /e\.kind <> 'preply'/, 'imported lessons never go back to a Google calendar');
});
