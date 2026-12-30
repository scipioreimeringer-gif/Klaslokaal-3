// v240: word list above the canvas, notepad below it; new words come from the canvas and never from a recording.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {AGAIN, boardWords, meaningLang, wordBoard} from '../../lib/classroomWords.ts';
import {recordedWords} from '../../lib/vocab/unit.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), read = f => readFileSync(path.join(root, f), 'utf8');
const DAY = '2027-01-05', day = iso => iso.slice(0, 10);
const row = (id, term, x = {}) => ({id, term, translation: 'm-' + id, source: 'canvas', status: 'new', lesson_date: '2026-12-01', created_at: '2026-12-01T10:00:00Z', due_at: '2027-01-02', lang: 'nl', ...x});

test('this lesson: the newest first, also an old word that came back; earlier: whose turn it is first', () => {
  const rows = [row('b', 'de fiets', {lesson_date: DAY, created_at: DAY + 'T10:05:00Z'}), row('a', 'de kaas', {lesson_date: DAY, created_at: DAY + 'T10:01:00Z'}), row('c', 'de trein'),
    row('later', 'de boot', {due_at: '2027-02-01'}), row('first', 'de auto', {due_at: '2026-12-20'}), row('done', 'de tafel', {status: 'mastered'}), row('lvl', 'de stoel', {source: 'level', lesson_date: DAY}), row('zin', 'ik heb geen spijt')];
  const b = boardWords(rows, new Set(['c']), DAY, 'nl', 'nl', day);
  assert.deepEqual(b.today.map(w => [w.id, !!w.fresh]), [['b', true], ['a', true], ['c', false]]);
  assert.deepEqual(b.again.map(w => w.id), ['first', 'later'], 'no mastered word, no level word, no sentence');
  const many = Array.from({length: 40}, (_, i) => row('n' + i, 'woord' + i)); assert.equal(boardWords(many, new Set(), DAY, 'nl', 'nl', day).again.length, AGAIN);
});
test('the meaning is in the language the learner practises with; without one: English', () => {
  assert.equal(meaningLang([], 'nl', 'nl'), 'en'); assert.equal(meaningLang([], 'en', 'nl'), 'nl');
  assert.equal(meaningLang([{gloss: {tr_pt: 'o queijo', def: 'x'}}, {gloss: {tr_pt: 'a'}}, {gloss: {tr_en: 'b'}}, {gloss: null}], 'nl', 'nl'), 'pt');
});
test('a sentence is not added by itself, an expression is', async () => {
  const calls = [], saved = {};
  const q = {select: () => q, eq: () => q, ilike: (_, t) => { q.t = t; return q; }, limit: async () => ({data: saved[q.t] ? [saved[q.t]] : []})};
  const db = {from: () => q, rpc: async (n, a) => { calls.push([n, a]); const w = a.p_items[0]; saved[w.term] = {id: '1', term: w.term, translation: w.translation, source: 'teacher', approved_at: 'x', created_at: '2026-12-01T10:00:00Z'}; return {}; }};
  const w = wordBoard(db, {studentId: 's', lessonId: null, subject: async () => 'nl', ui: () => 'nl', today: () => DAY});
  assert.deepEqual(await w.add('ik ga morgen naar huis', '', false), {sentence: true}); assert.equal(calls.length, 0);
  assert.equal((await w.add('  het maakt   niet uit ', '', false)).word.term, 'het maakt niet uit');
  assert.equal((await w.add('de kaas', 'cheese', false)).known, false); assert.equal((await w.add('de kaas', '', false)).known, true);
  assert.deepEqual([calls[1][0], calls[1][1].p_source, calls[1][1].p_lesson_date, calls[1][1].p_items[0].kind], ['vocab_merge', 'teacher', DAY, 'word']);
  assert.equal((await w.add('ik ga morgen naar huis', '', true)).word.term, 'ik ga morgen naar huis', 'the teacher decides');
});
test('a recording gives no words; older reports keep showing theirs', () => {
  assert.deepEqual(recordedWords([{term: 'krekel'}], '2027-01-05'), []); assert.deepEqual(recordedWords([{term: 'krekel'}, {term: ''}], '2026-12-20'), [{term: 'krekel'}]); assert.deepEqual(recordedWords(undefined, '2026-12-20'), []);
});
test('the notepad is stored with the page and is never read for words', () => {
  assert.ok(!/\.kb\b/.test(read('lib/server/vocab.ts') + read('lib/vocab/detect.ts') + read('lib/vocab/core.ts')));
  assert.match(read('lib/server/context.ts'), /p\.kb/, 'the lesson report does read it');
});

/* two notepads talking to each other, with the code of the classroom itself */
const html = read('public/legacy/index.html'), at = html.indexOf('=== v240: WORD LIST ABOVE'), code = html.slice(html.indexOf('(function(){', at), html.indexOf('\n})();', at) + 6);
function pad(isT, wire, words) {
  const made = [], node = tag => { const n = {tag, tagName: tag.toUpperCase(), style: {}, on: {}, kids: [], value: '', className: '', hidden: false, selectionStart: 0, selectionEnd: 0, scrollHeight: 50, classList: {toggle() {}, add() {}}, setAttribute() {}, getAttribute: () => '', appendChild(c) { this.kids.push(c); return c; }, insertBefore() {}, contains: () => false,
    addEventListener(e, f) { this.on[e] = f; }, setSelectionRange(a, b) { this.selectionStart = a; this.selectionEnd = b; }, querySelector() { return node('span'); }, focus() { doc.activeElement = this; }, scrollIntoView() {}}; made.push(n); return n; };
  const doc = {createElement: node, head: node('head'), activeElement: null}, pCv = node('section'), body = node('div'); body.parentNode = pCv; const timers = [], page = {id: 'p1', v: ''}; let ids = 0;
  const win = {__cvNote: v => { if (typeof v === 'string') page.v = v; return page; }}, names = {$: id => id === 'pCv' ? pCv : body, window: win, document: doc, isT, SB: true, bridge: () => ({words}), T: s => s, online: () => true, send: m => wire.push(m), sendBig: m => wire.push(m), sendState() {}, uid: () => 'id' + isT + ++ids, allowed: () => true, mqPhone: {matches: false}, setTimeout: f => timers.push(f), clearTimeout: i => { if (i) timers[i - 1] = null; }};
  const hello = new Function(...Object.keys(names), code + '\nreturn () => sendState();')(...Object.values(names));
  const ta = made.find(n => n.tag === 'textarea');
  return {ta, page, hello, turn(id, v) { page.id = id; page.v = v; win.__v240page(); }, got: m => win.__v240(m), type(v, caret = v.length) { ta.value = v; ta.selectionStart = ta.selectionEnd = caret; doc.activeElement = ta; ta.on.input(); }, run() { for (const f of timers.splice(0)) f?.(); }};
}
const two = () => { const toS = [], toT = [], t = pad(true, toS), s = pad(false, toT); t.hello(); toS.splice(0).forEach(s.got); return {toS, toT, t, s}; };
test('notepad: small changes, the caret stays, the text is stored with the page', () => {
  const {toS, toT, t, s} = two();
  t.type('Ik loop.'); assert.deepEqual([toS[0].t, toS[0].a, toS[0].d, toS[0].x], ['kbop', 0, 0, 'Ik loop.']); toS.splice(0).forEach(s.got); assert.equal(s.ta.value, 'Ik loop.');
  s.type('Ik loop. Jij ook'); toT.splice(0).forEach(t.got); assert.equal(t.ta.value, 'Ik loop. Jij ook'); assert.equal(t.page.v, 'Ik loop. Jij ook');
  t.type('Nu: Ik loop. Jij ook'); toS.splice(0).forEach(s.got); assert.equal(s.ta.selectionStart, 20, 'the student keeps typing at the same word');
});
test('notepad: both type at the same moment on a slow connection; nobody\'s letters get mixed up', () => {
  let seed = 7; const rnd = n => ((seed = (seed * 48271) % 2147483647) >> 8) % n;
  for (let round = 0; round < 60; round++) {
    const {toS, toT, t, s} = two(); t.type('AAAA\nBBBB'); toS.splice(0).forEach(s.got);
    const say = {t: [...'docent zegt iets'], s: [...'leerling typt mee']}, at = {t: 'AAAA', s: 'BBBB'};
    const step = (p, k) => { const c = say[k].shift(); if (c === undefined) return; const v = p.ta.value, i = at[k]; const j = v.indexOf(i) + i.length; at[k] += c; p.type(v.slice(0, j) + c + v.slice(j), j + 1); };
    while (say.t.length || say.s.length || toS.length || toT.length) { const r = rnd(4); if (r === 0) step(t, 't'); else if (r === 1) step(s, 's'); else if (r === 2 && toS.length) s.got(toS.shift()); else if (r === 3 && toT.length) t.got(toT.shift()); if (rnd(15) === 0) t.run(); }
    assert.equal(t.ta.value, 'AAAAdocent zegt iets\nBBBBleerling typt mee'); assert.equal(s.ta.value, t.ta.value);
  }
});
test('notepad: whatever both do at once, the texts are the same afterwards', () => {
  let seed = 3; const rnd = n => ((seed = (seed * 48271) % 2147483647) >> 8) % n;
  for (let round = 0; round < 80; round++) {
    const {toS, toT, t, s} = two(); t.type('een twee drie vier vijf zes');
    for (let i = 0; i < 60; i++) { const r = rnd(4), p = r === 0 ? t : s; if (r < 2) { const v = p.ta.value, a = rnd(v.length + 1), d = rnd(5); p.type(v.slice(0, a) + 'xyz'.slice(rnd(4)) + v.slice(a + d), a); } else if (r === 2 && toS.length) s.got(toS.shift()); else if (toT.length) t.got(toT.shift()); }
    for (let k = 0; k < 4; k++) { toT.splice(0).forEach(t.got); t.run(); toS.splice(0).forEach(s.got); }
    assert.equal(s.ta.value, t.ta.value); assert.equal(t.page.v, t.ta.value);
  }
});
test('notepad: another page; what the student was still typing on the page of before is dropped', () => {
  const {toS, toT, t, s} = two(); t.type('pagina een'); toS.splice(0).forEach(s.got); s.type('pagina een!'); t.turn('p2', 'pagina twee'); toT.splice(0).forEach(t.got); toS.splice(0).forEach(s.got);
  assert.equal(t.page.v, 'pagina twee'); assert.equal(s.ta.value, 'pagina twee');
});
test('the rows for the student are arrays of the classroom page itself (PeerJS refuses those of the page around it)', async () => {
  const wire = [], list = vm.runInNewContext("({target: 'en', again: [], today: [{id: '1', term: 'de kaas', tr: 'cheese'}]})"), t = pad(true, wire, {list: async () => list});
  t.run(); await new Promise(r => setImmediate(r)); t.run();
  const m = wire.filter(x => x.t === 'wl').at(-1); assert.equal(m.l.constructor, Array); assert.deepEqual(m.l, [['1', 'de kaas', 'cheese', 1]]);
});
test('strange messages do no harm, and a student cannot send words', () => {
  const {t, s} = two(); t.type('abc');
  for (const m of [{t: 'kbop'}, {t: 'kbop', e: 'idtrue2', o: 99, a: -5, d: 99, x: 'x'}, {t: 'kbop', e: 'old', x: 'weg'}, {t: 'wl', l: [['1', '<b>']]}, {t: 'kb', v: 'weg'}]) assert.doesNotThrow(() => t.got(m));
  assert.equal(t.ta.value, 'x', '"kb" from the student is ignored');
  for (const m of [{t: 'wl'}, {t: 'wl', l: [null, 3]}, {t: 'kb'}]) assert.doesNotThrow(() => s.got(m));
});
