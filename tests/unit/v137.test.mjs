// v137: the owner's own Google appointments with their title (explicit choice), and the agenda refreshes itself.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {blockBody, ownBusyTimes} from '../../lib/gcal/times.ts';
const read = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const at = {start: {dateTime: '2027-01-11T12:00:00Z'}, end: {dateTime: '2027-01-11T13:00:00Z'}};

test('a title only after the choice, and never in a block for Preply', () => {
  const items = [{id: 'a', summary: ' Tandarts ', ...at}, {id: 'b', summary: '  ', ...at}, {id: 'c', ...at}];
  assert.ok(ownBusyTimes(items, 'UTC', x => x).every(x => !('title' in x)));
  const out = ownBusyTimes(items, 'UTC', x => x, true); assert.deepEqual(out.map(x => x.title), ['Tandarts', undefined, undefined]);
  assert.deepEqual(Object.keys(blockBody(out[0])).sort(), ['end', 'start', 'status', 'summary', 'transparency']); assert.equal(blockBody(out[0]).summary, 'Busy');
});
test('Google is asked for the title only for calendars with that choice', () => {
  assert.match(read('lib/server/shield.ts'), /items\(id,\$\{cal\.titles \? 'summary,' : ''\}status/);
});
test('the privacy policy tells about it in both languages', () => {
  const s = read('lib/legal/privacy.ts'); assert.ok(!/never the title|nooit de titel/.test(s)); assert.match(s, /tick that you want to see the titles/); assert.match(s, /aanvinkt dat je de titels wilt zien/);
});
