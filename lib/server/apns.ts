import 'server-only';
// v256: push messages to the iPhone app, straight to Apple (no package, no paid service). Needs a key with "Apple Push Notifications service"
// from developer.apple.com: APNS_KEY_ID and APNS_KEY (the text of the .p8 file). Neither the key nor a phone's token is ever logged.
import {createPrivateKey, sign} from 'node:crypto';
import http2 from 'node:http2';

const TEAM = process.env.APNS_TEAM_ID || '2XAWNN63J6', APP = 'com.lingavio.app', HOST = 'https://api.push.apple.com';
export const pushConfigured = () => !!(process.env.APNS_KEY_ID && process.env.APNS_KEY);
/** The key as it was pasted: with line ends, on one line, with \n in the text, or without the first and last line. */
export const pem = (raw: string) => `-----BEGIN PRIVATE KEY-----\n${raw.replace(/\\n/g, '').replace(/-----[A-Z ]+-----/g, '').replace(/\s+/g, '').replace(/(.{64})/g, '$1\n').trim()}\n-----END PRIVATE KEY-----\n`;
const b64 = (s: string) => Buffer.from(s).toString('base64url');
let kept: {jwt: string; at: number} | null = null;
/** Apple wants the same proof for at least 20 minutes and refuses one of more than an hour. */
function proof() {
  if (kept && Date.now() - kept.at < 40 * 60e3) return kept.jwt;
  const at = Date.now(), text = b64(JSON.stringify({alg: 'ES256', kid: process.env.APNS_KEY_ID!.trim()})) + '.' + b64(JSON.stringify({iss: TEAM, iat: Math.floor(at / 1000)}));
  const jwt = text + '.' + sign('sha256', Buffer.from(text), {key: createPrivateKey(pem(process.env.APNS_KEY!)), dsaEncoding: 'ieee-p1363'}).toString('base64url');
  kept = {jwt, at}; return jwt;
}

export type Push = {token: string; /** one message on the phone per id: a newer one takes its place */ id: string; text: string; data: Record<string, string>};
/** 'gone' = the app is no longer on that phone. */
export async function sendPush(list: Push[], host = HOST): Promise<('sent' | 'gone' | 'failed')[]> {
  if (!list.length) return [];
  const jwt = proof(), s = http2.connect(host), broken = new Promise<never>((_, no) => s.on('error', no)); broken.catch(() => {});
  const one = (p: Push) => new Promise<'sent' | 'gone' | 'failed'>(done => {
    const r = s.request({':method': 'POST', ':path': '/3/device/' + p.token, authorization: 'bearer ' + jwt, 'apns-topic': APP, 'apns-push-type': 'alert', 'apns-priority': '10', 'apns-expiration': String(Math.floor(Date.now() / 1000) + 86400), 'apns-collapse-id': p.id});
    let code = 0, body = '';
    r.setEncoding('utf8'); r.setTimeout(8000, () => r.close(http2.constants.NGHTTP2_CANCEL));
    r.on('response', h => { code = Number(h[':status']); }); r.on('data', c => { body += c; }); r.on('error', () => done('failed'));
    r.on('close', () => { const why = /"reason"\s*:\s*"(\w+)"/.exec(body)?.[1] || '';
      if (code !== 200) console.error('push: Apple answered', code, why);
      done(code === 200 ? 'sent' : code === 410 || why === 'BadDeviceToken' || why === 'Unregistered' ? 'gone' : 'failed'); });
    r.end(JSON.stringify({aps: {alert: {body: p.text}, sound: 'default'}, ...p.data}));
  });
  try { return await Promise.race([Promise.all(list.map(one)), broken]); } catch { return list.map(() => 'failed' as const); } finally { s.close(); }
}
