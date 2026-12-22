// v136: trial lesson link — no e-mail address, one student, one day.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {isTrial, trialMail, trialOver} from '../../lib/invite.ts';
const read = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');

test('the stand-in address is unique, recognisable and can never be a real mailbox', () => {
  const a = trialMail(), b = trialMail(); assert.notEqual(a, b); assert.match(a, /^proefles-[0-9a-f]{32}@proefles\.invalid$/); assert.ok(isTrial(a) && isTrial(a.toUpperCase()));
  for (const x of ['', null, undefined, 'lars@gmail.com', 'x@proefles.invalid.com', 'proefles.invalid@gmail.com']) assert.equal(isTrial(x), false);
});
test('the trial login ends too, but never in the middle of a lesson on the day of the link', () => {
  const now = Date.parse('2026-12-23T12:00:00Z'), u = (email, h) => ({email, created_at: '2026-12-01T00:00:00Z', last_sign_in_at: new Date(now - h * 3600e3).toISOString()});
  assert.equal(trialOver(u(trialMail(), 25), now), false); assert.equal(trialOver(u(trialMail(), 31), now), true); assert.equal(trialOver(u('lars@x.test', 999), now), false); assert.equal(trialOver(null, now), false);
});
test('the stand-in address never reaches Google Calendar', () => {
  assert.match(read('lib/server/gcal.ts'), /isTrial\(r\.student_email\) \? \{\.\.\.r, student_email: null\}/);
});
test('without the server key nothing is created', () => {
  const s = read('components/TrialLink.tsx'); assert.ok(s.indexOf('await trialReady()') > 0 && s.indexOf('await trialReady()') < s.indexOf(".insert("));
});
