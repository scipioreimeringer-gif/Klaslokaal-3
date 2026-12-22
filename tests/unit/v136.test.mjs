// v136: trial lesson link — no e-mail address, one student, one day.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {checkKey, cleanKey, isPublicKey} from '../../lib/keyCheck.ts';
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
  const s = read('components/TrialLink.tsx'); assert.ok(s.indexOf('await keyProblem()') > 0 && s.indexOf('await keyProblem()') < s.indexOf(".insert("));
});
test('the key check names the real cause and never shows the key', async () => {
  const jwt = role => 'h.' + Buffer.from(JSON.stringify({role})).toString('base64url') + '.s';
  assert.equal(cleanKey(' "sb_secret_x"\n'), 'sb_secret_x'); assert.equal(cleanKey(undefined), '');
  assert.ok(isPublicKey('sb_publishable_x') && isPublicKey(jwt('anon'))); assert.ok(!isPublicKey('sb_secret_x') && !isPublicKey(jwt('service_role')));
  const db = (table, auth) => () => ({from: () => ({select: () => ({limit: async () => table})}), auth: {admin: {getUserById: async () => ({error: auth})}}});
  const fine = {status: 200, error: null}, none = {status: 404}, go = (k, a, b) => checkKey(k, db(a, b));
  assert.deepEqual(await go('', fine, none), {state: 'nokey'}); assert.deepEqual(await go('sb_publishable_x', fine, none), {state: 'public'}); assert.deepEqual(await go('sb_secret_x', fine, none), {state: 'ready'});
  assert.deepEqual(await go('sb_secret_x', {status: 401, error: {message: 'Invalid API key'}}, {status: 401}), {state: 'refused'});
  assert.deepEqual(await go('sb_secret_x', {status: 403, error: {code: '42501'}}, none), {state: 'trouble', code: '42501'});
  assert.deepEqual(await checkKey('sb_secret_x', () => { throw new Error('sb_secret_x'); }), {state: 'trouble', code: 'net'});
});
