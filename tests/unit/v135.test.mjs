// v135: an invitation link opens only accounts made by a link of the same teacher; everyone else logs in.
import test from 'node:test'; import assert from 'node:assert/strict';
import {enterByInvitation, lookAtInvitation, isDirect, maskMail} from '../../lib/invite.ts';
import {makeProof, checkProof} from '../../lib/server/inviteProof.ts';
const T = 'teacher-1', NOW = Date.parse('2026-12-22T10:00:00Z');
function world({inv = {}, students, users = []} = {}) {
  const log = []; const t = {
    student_invitations: [{token_hash: 'h', student_id: 's1', teacher_id: T, claimed_at: null, created_at: '2026-12-22T09:00:00Z', expires_at: '2026-12-25T00:00:00Z', ...inv}],
    students: students || [{id: 's1', teacher_id: T, name: 'Lars', email: 'lars@x.test', user_id: null}],
    get profiles() { return [{id: T, email: 't@x.test', role: 'teacher', full_name: 'Docent'}, ...users.map(u => ({id: u.id, email: u.email, role: u.role || 'student'}))]; }};
  const from = n => { let r = t[n], set = null; const q = {select: () => { if (set) { r.forEach(x => Object.assign(x, set)); log.push('write ' + n); } return q; }, update: v => { set = v; return q; }, is: (k, v) => { r = r.filter(x => (x[k] ?? null) === v); return q; }, eq: (k, v) => { r = r.filter(x => x[k] === v); return q; }, limit: () => q,
    maybeSingle: async () => ({data: r[0] || null, error: null}), then: (f, g) => Promise.resolve({data: r, error: null}).then(f, g)}; return q; };
  const admin = {
    createUser: async a => { log.push('create'); if (users.some(u => u.email === a.email)) return {data: {user: null}, error: {message: 'email_exists'}}; const u = {id: 'new', identities: [{provider: 'email'}], ...a}; users.push(u); return {data: {user: u}, error: null}; },
    getUserById: async id => ({data: {user: users.find(u => u.id === id) || null}, error: null}),
    generateLink: async ({email}) => { log.push('link'); return {data: {user: users.find(u => u.email === email), properties: {hashed_token: 'secret'}}, error: null}; }};
  return {log, users, t, look: () => lookAtInvitation({from}, 'h', NOW), go: (now = NOW) => enterByInvitation({from, auth: {admin}}, 'h', now)};
}
const made = {id: 'u1', email: 'lars@x.test', app_metadata: {teachy_invite: T}, identities: [{provider: 'email'}]};
const linked = [{id: 's1', teacher_id: T, name: 'Lars', email: 'lars@x.test', user_id: 'u1'}];
const refused = async w => { assert.deepEqual(await w.go(), {state: 'login', student: 's1'}); assert.ok(!w.log.includes('link'), 'no sign-in token was made'); assert.ok(!w.log.some(x => x.startsWith('write')), 'nothing linked'); };

test('a new student is let in; the account is marked with the teacher', async () => {
  const w = world(); assert.deepEqual(await w.go(), {state: 'in', hash: 'secret', student: 's1'}); assert.equal(w.t.students[0].user_id, 'new'); assert.ok(w.t.student_invitations[0].claimed_at); assert.equal((await w.go()).state, 'in', 'the link keeps working'); assert.deepEqual(w.users[0].app_metadata, {teachy_invite: T});
});
test('the same student on another device, linked or not yet', async () => {
  assert.equal((await world({students: linked, users: [made]}).go()).state, 'in'); assert.equal((await world({users: [made]}).go()).state, 'in');
});
test('an account that was not made by such a link is never opened', async () => {
  await refused(world({users: [{...made, app_metadata: {}}]}));                                  // own e-mail login
  await refused(world({users: [{...made, app_metadata: {}, role: 'admin'}]}));
  await refused(world({users: [{...made, role: 'teacher'}]}));                                   // became a teacher later
  await refused(world({users: [{...made, app_metadata: {teachy_invite: 'teacher-2'}}]}));
  await refused(world({users: [{...made, identities: [{provider: 'email'}, {provider: 'google'}]}]}));
  await refused(world({students: linked, users: [{...made, email: 'other@x.test'}]}));
});
test('an address or account another teacher also has must log in', async () => {
  await refused(world({students: [{id: 's1', teacher_id: T, name: 'Lars', email: 'lars@x.test', user_id: null}, {id: 's2', teacher_id: 'teacher-2', email: 'lars@x.test', user_id: null}]}));
  await refused(world({students: [...linked, {id: 's2', teacher_id: 'teacher-2', email: 'old@x.test', user_id: 'u1'}], users: [made]}));
});
test('the link keeps working after 7 days, until the teacher disconnects or archives the student', async () => {
  assert.equal((await world({inv: {created_at: '2026-12-22T00:00:00Z', expires_at: '2026-12-29T00:00:00Z'}}).go(Date.parse('2027-02-01T00:00:00Z'))).state, 'in');
  assert.equal((await world({inv: {claimed_at: '2026-12-22T09:30:00Z'}, students: linked, users: [made]}).go()).state, 'in');
  const old = {created_at: '2026-12-20T00:00:00Z'};
  for (const o of [{inv: {claimed_at: '2026-12-22T09:30:00Z'}}, {students: [{...linked[0], archived_at: '2026-12-22T09:30:00Z'}]}, {inv: {token_hash: 'x'}}, {inv: {...old, claimed_at: '2026-12-21T00:00:00Z'}, students: linked}, {inv: {...old, expires_at: '2026-12-22T09:59:00Z'}}]) {
    const w = world(o); assert.deepEqual(await w.go(), {state: 'gone'}); assert.deepEqual(await w.look(), {state: 'gone'}); assert.deepEqual(w.log, []); }
});
test('"Ben jij dit?" shows the name and a masked address and changes nothing', async () => {
  const w = world(); assert.deepEqual(await w.look(), {state: 'ask', student: 's1', name: 'Lars', teacher: 'Docent', mail: 'l…@x.test'}); assert.deepEqual(w.log, []); assert.equal(maskMail('a@b.nl'), 'a…@b.nl');
});
test('connecting: Google or the proof from the e-mail ends the "direct" account', () => {
  assert.equal(isDirect(made), true); assert.equal(isDirect({...made, app_metadata: {}}), false); assert.equal(isDirect({...made, identities: [{provider: 'email'}, {provider: 'google'}]}), false); assert.equal(isDirect(null), false);
  const p = makeProof('u1', 'key', NOW); assert.equal(checkProof(p, 'u1', 'key', NOW), true);
  for (const x of [[p, 'u2', 'key', NOW], [p, 'u1', 'other', NOW], [p, 'u1', 'key', NOW + 90000e3], ['', 'u1', 'key', NOW], ['9999999999999.' + '0'.repeat(64), 'u1', 'key', NOW], [p, 'u1', '', NOW]]) assert.equal(checkProof(...x), false);
});
