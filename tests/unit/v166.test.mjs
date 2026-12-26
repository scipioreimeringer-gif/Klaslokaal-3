// v166: deleting an account — files are removed completely, a failure stays queued, and the server never works around the database's check.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {removeAccountFiles} from '../../lib/accountFiles.ts';
const U = '11111111-1111-4111-8111-111111111111', S = '22222222-2222-4222-8222-222222222222';
function fake(queue, store, broken = '') {
  const removed = [];
  return {removed, queue, from: () => ({select: () => ({order: () => ({limit: async () => ({data: [...queue], error: null})})}), delete: () => ({eq: async (_, id) => { queue.splice(queue.findIndex(x => x.id === id), 1); return {error: null}; }})}),
    storage: {from: b => ({
      list: async (p, {limit, offset}) => { const names = new Map(); for (const f of store[b] || []) if (f.startsWith(p + '/')) { const r = f.slice(p.length + 1), i = r.indexOf('/'); names.set(i < 0 ? r : r.slice(0, i), i < 0); }
        return {data: [...names].slice(offset, offset + limit).map(([name, file]) => ({name, id: file ? name : null})), error: null}; },
      remove: async f => { if (b === broken) return {error: new Error('x')}; removed.push(...f.map(x => b + ':' + x)); return {error: null}; }})}};
}
test('folders with sub-folders and more than one page are removed; other people\'s files stay', async () => {
  const many = Array.from({length: 230}, (_, i) => `${S}/${i}.webm`);
  const db = fake([{id: 1, bucket: 'recordings', path: S + '/'}, {id: 2, bucket: 'chat-files', path: S + '/'}, {id: 3, bucket: 'homework', path: U + '/a.pdf'}],
    {recordings: [...many, U + '/other.webm'], 'chat-files': [`${S}/${U}/x.pdf`], homework: [U + '/a.pdf', U + '/b.pdf']});
  assert.equal(await removeAccountFiles(db), 0); assert.equal(db.queue.length, 0); assert.equal(db.removed.length, 232);
  assert.ok(db.removed.includes(`chat-files:${S}/${U}/x.pdf`) && !db.removed.some(x => /other|b\.pdf/.test(x)));
});
test('a failure stays in the queue; never a whole bucket', async () => {
  const db = fake([{id: 1, bucket: 'recordings', path: S + '/'}, {id: 2, bucket: 'avatars', path: '/'}, {id: 3, bucket: 'homework', path: U + '/'}], {recordings: [S + '/1.webm'], avatars: ['x/1.png'], homework: [U + '/a.pdf']}, 'recordings');
  assert.equal(await removeAccountFiles(db), 2); assert.deepEqual(db.queue.map(x => x.id), [1, 2]); assert.deepEqual(db.removed, [`homework:${U}/a.pdf`]);
});
test('the route: the person\'s own session decides, before the server key reads anything', () => {
  const r = readFileSync('app/api/account/route.ts', 'utf8');
  assert.ok(r.indexOf("db.rpc('account_delete_preview'") > 0 && r.indexOf("db.rpc('account_delete_preview'") < r.indexOf('own.rpc(fn)'));
  assert.match(r, /await db\.rpc\('delete_account'/); assert.doesNotMatch(r, /srv\.rpc\('delete_account'|auth\.admin/);
});
