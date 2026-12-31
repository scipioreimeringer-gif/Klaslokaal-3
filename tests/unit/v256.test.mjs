// v256: choosing notifications, and the push message to Apple (against a small stand-in for Apple's server).
import test from 'node:test';
import assert from 'node:assert/strict';
import http2 from 'node:http2';
import {generateKeyPairSync, verify} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {LEADS, NO_NOTICES, planNotices, readSettings} from '../../lib/notices.ts';
import {NOTE_CHOICES, NOTE_GROUP, NOTE_KINDS, noteLink, pushText} from '../../lib/notifications.ts';
import {M} from '../../lib/i18n/messages.ts';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

test('before a lesson: exactly the chosen moments, none chosen = nothing', () => {
  const now = Date.parse('2027-01-04T12:00:00Z'), start = Date.parse('2027-01-08T12:00:00Z'), x = {now, starts: [new Date(start).toISOString()], lastEnds: [], learner: false, doneToday: false};
  const l = planNotices({...x, settings: {...NO_NOTICES, lesson: [10, 180]}});
  assert.deepEqual(l.map(n => [(start - n.at) / 60e3, n.lead]), [[180, 180], [10, 10]]);
  assert.equal(planNotices({...x, settings: NO_NOTICES}).length, 0);
});
test('what a phone kept before stays: on = a day and half an hour, strange values go', () => {
  assert.deepEqual(readSettings('{"lesson":true}').lesson, [30, 1440]); assert.deepEqual(readSettings('{"lesson":false}').lesson, []);
  assert.deepEqual(readSettings('{"lesson":[1440,7,"x",10]}').lesson, [10, 1440]);
});
test('every kind has a switch on one of the two sides, with a translated text', () => {
  assert.deepEqual(Object.keys(NOTE_GROUP).sort(), [...NOTE_KINDS].sort());
  const groups = new Set([...NOTE_CHOICES.teacher, ...NOTE_CHOICES.student].map(c => c[0])); assert.deepEqual([...groups].sort(), [...new Set(Object.values(NOTE_GROUP))].sort());
  for (const k of [...[...NOTE_CHOICES.teacher, ...NOTE_CHOICES.student].map(c => c[1]), ...LEADS.flatMap(l => [l.label, l.title]), ...NOTE_KINDS.map(kind => pushText({kind, data: {}})[0])]) assert.ok(M[k], k);
});
test('no name, title or score in a push message', () => {
  for (const kind of NOTE_KINDS) assert.doesNotMatch(pushText({kind, data: {title: 'GEHEIM', topics: ['GEHEIM'], score: 77, total: 88, count: 2}}).join(' '), /GEHEIM|77|88/, kind);
  assert.deepEqual(pushText({kind: 'lesson_planned', data: {count: 5}}), ['{0} nieuwe lessen gepland', 5]);
});
test('the app opens every page that a push message can point to, and nothing else', () => {
  const re = new RegExp(/!\/(\^.*?\$)\/\.test\(path\)/.exec(read('mobile/src/app.ts'))[1]), id = '7b1efb2f-ff7d-4bdf-8b73-1fbedb20a5ec';
  for (const kind of NOTE_KINDS) assert.match(noteLink({id, kind, student_id: id, ref_id: id, data: {key: 'day-2027-01-01', game: 'quiz', day: '2027-01-01'}}), re, kind);
  for (const bad of ['https://x.test/?a', '//x.test?a', '/beheer?x', '/?x=<b>', 'javascript:1?']) assert.doesNotMatch(bad, re);
});
test('Apple gets a valid request; a phone without the app is reported as gone', async () => {
  const {privateKey, publicKey} = generateKeyPairSync('ec', {namedCurve: 'P-256'}), key = privateKey.export({type: 'pkcs8', format: 'pem'});
  Object.assign(process.env, {APNS_KEY_ID: 'KEY1234567', APNS_KEY: key.replace(/\n/g, '\\n')});
  const js = stripTypeScriptTypes(read('lib/server/apns.ts').replace("import 'server-only';", '')), {sendPush, pem} = await import('data:text/javascript,' + encodeURIComponent(js));
  for (const raw of [key, key.replace(/\n/g, ' '), key.replace(/\n/g, '\\n'), key.replace(/-----[^-]+-----|\n/g, '')]) assert.equal(pem(raw), key, 'the key works however it was pasted');
  const seen = [], srv = http2.createServer(); srv.on('stream', (s, h) => { let b = ''; s.on('data', c => { b += c; }); s.on('end', () => { seen.push({h, b: JSON.parse(b)}); const gone = h[':path'].endsWith('b'); s.respond({':status': gone ? 410 : 200}); s.end(gone ? '{"reason":"Unregistered"}' : ''); }); });
  await new Promise(r => srv.listen(0, r)); const host = 'http://localhost:' + srv.address().port, log = console.error; console.error = () => {};
  try {
    assert.deepEqual(await sendPush([{token: 'a', id: 'n1', text: 'Hoi', data: {path: '/agenda?les=1', mode: 'teacher'}}, {token: 'b', id: 'n1', text: 'Hoi', data: {}}], host), ['sent', 'gone']);
    const {h, b} = seen.find(x => x.h[':path'] === '/3/device/a'); assert.equal(h['apns-topic'], 'com.lingavio.app'); assert.equal(h['apns-push-type'], 'alert');
    assert.deepEqual(b, {aps: {alert: {body: 'Hoi'}, sound: 'default'}, path: '/agenda?les=1', mode: 'teacher'});
    const [a, c, sig] = h.authorization.slice(7).split('.'); assert.ok(verify('sha256', Buffer.from(a + '.' + c), {key: publicKey, dsaEncoding: 'ieee-p1363'}, Buffer.from(sig, 'base64url')));
  } finally { srv.close(); }
  assert.deepEqual(await sendPush([{token: 'a', id: 'n', text: 'x', data: {}}], 'http://localhost:1'), ['failed'], 'Apple cannot be reached: no crash'); console.error = log;
});
test('TestFlight never depends on push: without it the app still goes out', () => {
  const w = read('.github/workflows/testflight.yml'); assert.match(w, /else echo '::warning title=push/); assert.ok(w.indexOf('export_app ios/ExportOptions.plist') > w.indexOf('push-sign.sh "$app" off'));
});
