// v135: the proof inside the "connect your account" e-mail. Only who reads that mailbox has it, so only they can turn an
// account made by an invitation link into their own (after which links no longer open it without logging in).
import {createHmac, timingSafeEqual} from 'node:crypto';
const sign = (uid: string, until: number, key: string) => createHmac('sha256', key).update('teachy-own:' + uid + ':' + until).digest('hex');
export const makeProof = (uid: string, key: string, now = Date.now()) => { const until = now + 86400e3; return until + '.' + sign(uid, until, key); };
export function checkProof(proof: string, uid: string, key: string, now = Date.now()) {
  const [until, sig] = proof.split('.'); if (!key || !/^\d{13}$/.test(until) || !/^[0-9a-f]{64}$/.test(sig || '') || Number(until) < now) return false;
  return timingSafeEqual(Buffer.from(sig), Buffer.from(sign(uid, Number(until), key)));
}
