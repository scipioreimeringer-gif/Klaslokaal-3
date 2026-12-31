// v256: may the app receive push messages? Asks App Store Connect and switches it on for com.lingavio.app when it is still off, so that
// nobody has to do that by hand. Uses the same key as sending to TestFlight. Prints "on"; anything else = build without push.
import {createPrivateKey, sign} from 'node:crypto';
const {ISSUER, KEY_ID, KEY, API = 'https://api.appstoreconnect.apple.com'} = process.env, APP = 'com.lingavio.app';
const b64 = s => Buffer.from(s).toString('base64url'), now = Math.floor(Date.now() / 1000);
const text = b64(JSON.stringify({alg: 'ES256', kid: KEY_ID, typ: 'JWT'})) + '.' + b64(JSON.stringify({iss: ISSUER, iat: now, exp: now + 600, aud: 'appstoreconnect-v1'}));
const jwt = text + '.' + sign('sha256', Buffer.from(text), {key: createPrivateKey(KEY), dsaEncoding: 'ieee-p1363'}).toString('base64url');
async function ask(path, body) {
  const r = await fetch(API + path, {method: body ? 'POST' : 'GET', headers: {authorization: 'Bearer ' + jwt, 'content-type': 'application/json'}, body: body && JSON.stringify(body)});
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(r.status + ' ' + (j.errors?.[0]?.code || '')); return j;
}
const id = (await ask('/v1/bundleIds?filter[identifier]=' + APP + '&limit=200')).data.find(b => b.attributes.identifier === APP)?.id;
if (!id) throw new Error(APP + ' not found');
const has = (await ask(`/v1/bundleIds/${id}/bundleIdCapabilities`)).data.some(c => c.attributes.capabilityType === 'PUSH_NOTIFICATIONS');
if (!has) await ask('/v1/bundleIdCapabilities', {data: {type: 'bundleIdCapabilities', attributes: {capabilityType: 'PUSH_NOTIFICATIONS'}, relationships: {bundleId: {data: {type: 'bundleIds', id}}}}});
console.log('on');
