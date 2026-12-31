// v149: menu order, bell (notifications + tasks) and chat helpers.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {FILE_TYPES, fileProblem, shortName, sortThreads, splitLinks, unreadOf} from '../../lib/chat.ts';
import {noteHref, noteText} from '../../lib/notifications.ts';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => readFileSync(path.join(root, f), 'utf8');

test('links: only web addresses, without the punctuation around them', () => {
  const hrefs = s => splitLinks(s).filter(x => x.href).map(x => x.href);
  assert.deepEqual(hrefs('Kijk (https://x.nl/a_(b)), en www.taal.nl/oefening.'), ['https://x.nl/a_(b)', 'https://www.taal.nl/oefening']);
  assert.deepEqual(hrefs('javascript:alert(1) data:text/html,x https://'), []);
  for (const s of ['Hoi\nwww.taal.nl!', 'geen link', '', 'https://a.nl https://b.nl']) assert.equal(splitLinks(s).map(x => x.text).join(''), s, 'no text is lost');
});
test('files: allowed types are the same as in the bucket; no html or svg', () => {
  const sql = read('supabase/v149.sql');
  for (const m of Object.values(FILE_TYPES)) assert.ok(sql.includes(`'${m}'`), m);
  assert.equal(fileProblem({name: 'Les 1.PDF', size: 10}), ''); assert.equal(fileProblem({name: 'x.svg', size: 10}), 'type'); assert.equal(fileProblem({name: 'x.html', size: 10}), 'type');
  assert.equal(fileProblem({name: 'x.pdf', size: 21 * 1024 * 1024}), 'size'); assert.equal(fileProblem({name: 'x.pdf', size: 0}), 'size');
  const n = shortName('a'.repeat(300) + '.pdf'); assert.ok(n.length <= 200 && n.endsWith('.pdf'));
});
test('conversations: newest first; unread only of the visible ones', () => {
  const th = ['a', 'b', 'c'].map(id => ({id, name: id, sub: '', userId: null}));
  const over = [{student_id: 'c', last_at: '2026-12-25T10:00:00Z', unread: 2}, {student_id: 'z', last_at: '2026-12-26', unread: 5}];
  assert.deepEqual(sortThreads(th, over).map(x => x.id), ['c', 'a', 'b']); assert.equal(unreadOf(over, th), 2);
});
test('notifications: one lesson or a series, and where it leads', () => {
  assert.deepEqual(noteText({kind: 'lesson_cancelled', data: {}}), ['Les geannuleerd', 1]); assert.deepEqual(noteText({kind: 'lesson_cancelled', data: {count: 4}}), ['{0} lessen geannuleerd', 4]);
  assert.equal(noteHref({data: {}, kind: 'lesson_moved', ref_id: 'l1', student_id: 's'}), '/agenda?les=l1'); assert.match(noteHref({data: {}, kind: 'homework_feedback', ref_id: 'a', student_id: 's'}), /^\/mijn-profiel\?student=s&tab=huiswerk&werk=homework%3Aa$/);   // v175: the homework itself
});
test('menu: Leerlingen above Agenda (v242), tasks under the bell', () => {
  const nav = read('components/Nav.tsx');
  assert.ok(nav.indexOf("href:'/leerlingen',icon") < nav.indexOf("href:'/agenda',icon")); assert.doesNotMatch(nav, /'\/taken'/);
  assert.match(nav, /<ChatButton\/>.*<Bell\/>/);
});
