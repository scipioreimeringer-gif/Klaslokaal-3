// v180: one click on a link button copies the link, also when the link still has to be made
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {copySoon} from '../../lib/copySoon.ts';

const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const board = clipboard => Object.defineProperty(globalThis, 'navigator', {value: {clipboard}, configurable: true});
const later = v => new Promise(r => setTimeout(() => r(v), 20));

test('the clipboard is asked at once, inside the click, and gets the link when it is ready', async () => {
  let asked = false, got = ''; globalThis.ClipboardItem = class { constructor(d) { this.d = d; } };
  board({write: async ([i]) => { asked = true; got = await (await i.d['text/plain']).text(); }, writeText: async () => assert.fail('not needed')});
  const p = copySoon(later('https://x/1')); assert.equal(asked, true); assert.equal(await p, true); assert.equal(got, 'https://x/1');
});
test('an older browser copies afterwards; no link or no permission: says no and copies nothing', async () => {
  delete globalThis.ClipboardItem; const texts = []; board({write: async () => { throw new Error('no'); }, writeText: async x => { texts.push(x); }});
  assert.equal(await copySoon(later('https://x/2')), true); assert.equal(await copySoon(later('')), false); assert.equal(await copySoon(Promise.reject(new Error('offline'))), false);
  assert.deepEqual(texts, ['https://x/2']);
  board({write: async () => { throw new Error('no'); }, writeText: async () => { throw new Error('no'); }}); assert.equal(await copySoon(later('https://x/3')), false);
  board(undefined); assert.equal(await copySoon(later('https://x/4')), false);
});
test('all three link buttons copy in the click itself', () => {
  assert.match(read('app/leerlingen/page.tsx'), /onClick=\{\(\)=>void copySoon\(invite\(\)\)/); assert.match(read('components/TrialLink.tsx'), /void copySoon\(make\(\)\)/);
  assert.match(read('public/legacy/index.html'), /btn\.setAttribute\("aria-expanded", "true"\);\n\s+copyNow\(\);/);
});
