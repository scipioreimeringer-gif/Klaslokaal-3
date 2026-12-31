// v219: messages of the iPhone app about lessons and practice (planned on the phone).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {planNotices, readSettings, FIRST_NOTICES, NO_NOTICES, MAX} from '../../lib/notices.ts';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const at = (d, h, m = 0) => new Date(2027, 0, d, h, m), now = at(4, 12).getTime(), iso = d => d.toISOString();
const base = {now, settings: FIRST_NOTICES, starts: [], lastEnds: [], learner: true, doneToday: false};
const of = (l, k) => l.filter(x => x.kind === k).map(x => x.at);

const leads = (l, m) => l.filter(x => x.lead === m).map(x => x.at);

test('a lesson: a day before and half an hour before, and never something in the past', () => {
  const l = planNotices({...base, starts: [iso(at(6, 18)), iso(at(6, 18)), iso(at(5, 9)), iso(at(3, 9))]});
  assert.deepEqual(leads(l, 30), [at(5, 8, 30).getTime(), at(6, 17, 30).getTime()]);
  assert.deepEqual(leads(l, 1440), [at(5, 18).getTime()], 'the lesson of tomorrow 9:00 is less than a day away');
});
test('no new lesson: two and nine days after the last one, once for two teachers on the same day', () => {
  assert.deepEqual(of(planNotices({...base, lastEnds: [iso(at(3, 10)), iso(at(3, 15))]}), 'plan'), [at(5, 17).getTime(), at(12, 17).getTime()]);
  assert.deepEqual(of(planNotices({...base, lastEnds: [iso(at(20, 10))]}), 'plan')[0], at(22, 17).getTime(), 'a planned lesson moves the message');
  assert.equal(of(planNotices({...base, lastEnds: []}), 'plan').length, 0);
});
test('practice: at the chosen time, not today when it is done, less often for who stays away, and it stops after two weeks', () => {
  const l = of(planNotices(base), 'practice'); assert.deepEqual(l.slice(1, 5), [5, 6, 7, 10].map(d => at(d, 18).getTime())); assert.equal(l[0], at(4, 18).getTime()); assert.equal(l.at(-1), at(17, 18).getTime());
  assert.equal(of(planNotices({...base, doneToday: true}), 'practice')[0], at(5, 18).getTime());
  assert.equal(of(planNotices({...base, now: at(4, 20).getTime()}), 'practice')[0], at(5, 18).getTime());
  assert.equal(of(planNotices({...base, learner: false}), 'practice').length, 0);
});
test('everything off gives nothing, a full agenda stays under the limit of the iPhone, first things first', () => {
  const starts = Array.from({length: 80}, (_, i) => iso(at(5 + i, 10)));
  assert.equal(planNotices({...base, starts, lastEnds: [iso(at(3, 10))], settings: NO_NOTICES}).length, 0);
  const l = planNotices({...base, starts, lastEnds: [iso(at(3, 10))]}); assert.ok(l.length <= MAX && MAX < 64); assert.deepEqual(l, [...l].sort((a, b) => a.at - b.at));
});
test('saved settings: broken or strange values are not used', () => {
  assert.equal(readSettings(null), null); assert.equal(readSettings('{x'), null);
  assert.deepEqual(readSettings('{"lesson":true,"practice":"25:00"}'), {lesson: [30, 1440], plan: false, practice: null});
  assert.deepEqual(readSettings(JSON.stringify(FIRST_NOTICES)), FIRST_NOTICES);
});
test('no names in the messages, and nothing on the website', () => {
  const c = read('components/AppNotices.tsx');
  assert.doesNotMatch(c, /teacher_name|\.name\b|\.email/); assert.match(c, /const app = nativeApp\(\); if \(!app \|\| loading\) return;/);
  assert.match(c, /if \(!uid\) \{ void app\.notices\.plan\(\[\]\)/, 'signing out clears them');
  assert.match(read('mobile/src/app.ts'), /path === '\/agenda' \|\| path === '\/oefenen'/);
});
