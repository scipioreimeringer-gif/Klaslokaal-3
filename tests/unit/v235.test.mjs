// v235: a file opened in the lesson is at the student's screen at once, and both scroll through it (public/legacy/index.html).
// The block runs here on a small fake page; the real two-person flow was played in a browser (see NOTITIES.md).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const html = readFileSync(path.join(root, 'public/legacy/index.html'), 'utf8');
const at = html.indexOf('=== v235: A FILE IS IN THE LESSON');
const code = html.slice(html.indexOf('(function(){', at), html.indexOf('\n})();', at) + 6);

function node(tag = 'div') {
  const n = {tag, tagName: tag.toUpperCase(), style: {}, attrs: {}, kids: [], on: {}, hidden: false, textContent: '', scrollTop: 0, scrollLeft: 0, clientWidth: 0, clientHeight: 0, scrollWidth: 0, scrollHeight: 1e6, offsetParent: {},
    get firstChild() { return this.kids[0]; }, classList: {s: new Set(), contains(c) { return this.s.has(c); }, toggle(c, v) { if (v) this.s.add(c); else this.s.delete(c); }},
    setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k]; }, appendChild(c) { this.kids.push(c); return c; }, insertBefore(c) { this.kids.unshift(c); }, replaceChild(a, b) { this.kids[this.kids.indexOf(b)] = a; },
    addEventListener(e, f) { (this.on[e] ||= []).push(f); }, querySelector: () => null, getContext: () => ({}), closest: () => null};
  return n;
}
/** The classroom of one person with the v235 block in it. */
function room(isT, w, h) {
  const log = [], el = {}, $ = id => (el[id] ||= node()); $('slBody').clientWidth = w; $('slBody').clientHeight = h; $('slBody').scrollWidth = w;
  const open = {scr: false}, timers = [];
  const win = {__klasOpen: () => ({...open}), __klasTab: () => { open.scr = true; }, __klasToggle: (k, v) => { open.scr = v; }, matchMedia: () => ({matches: true}), __slScale: () => 1, __slZoom() {}, __slPan() {}, devicePixelRatio: 1};
  const SL = {key: null, screen: false, dc: {}, fit() {}, redrawObjs() {}, show(k) { SL.key = k; }};
  const document = {body: node(), head: node(), createElement: node, addEventListener() {}};
  const names = {$, window: win, document, SL, isT, T: s => s, toast() {}, send: m => log.push(m), online: () => true, objs: {}, images: {}, slides: [], inc: {}, sent: {}, queue: [], sending: false, conns: {}, drawing: null, screenStream: null, prevSlKey: null, pdfDoc: null,
    layout() {}, slInfo() {}, renderSlide() {}, goSlide() {}, readPdf() {}, sendState() {}, incomingChunk() {}, showScreen() {}, remoteObj() {}, removeObj() {}, clearKey() {}, sendSlide() {}, sendObjWhole() {}, drawObj() {}, allowed: () => true, uid: () => 'x',
    setInterval: () => 0, setTimeout: f => { timers.push(f); return timers.length; }, clearTimeout: i => { if (i) timers[i - 1] = null; }, requestAnimationFrame: f => f(), Image: function () { return node('img'); }, PointerEvent: function () {}};
  const get = new Function(...Object.keys(names), code + '\nreturn {go: k => goSlide(k), state: () => sendState(), slides: () => slides};')(...Object.values(names));
  return {log, open, SL, body: $('slBody'), info: $('slInfo'), get, got: m => win.__slDoc(m), run: () => { for (const f of timers.splice(0)) f?.(); }};
}
const A4 = 0.7071, WIDE = 1.7778;

test('the document opens at the student by itself, and closes and opens with the teacher', () => {
  const s = room(false, 1000, 600);
  s.got({t: 'sldoc', d: 'abc', a: [WIDE, WIDE, WIDE]}); assert.equal(s.SL.key, 'p:abc:1'); assert.equal(s.info.textContent, '1 / 3');
  s.got({t: 'slopen', on: true}); assert.equal(s.open.scr, true);
  s.got({t: 'slopen', on: false}); assert.equal(s.open.scr, false);
});
test('the student follows to the same place on a screen of another size', () => {
  const s = room(false, 390, 220); s.got({t: 'sldoc', d: 'abc', a: [A4, A4, A4]}); s.got({t: 'slopen', on: true});
  s.got({t: 'slpos', d: 'abc', i: 1, f: 0.5});
  const h = Math.round((390 - 16) / A4), y = 8 + h + 10; assert.ok(Math.abs(s.body.scrollTop - (y + h / 2 - 110)) <= 2, String(s.body.scrollTop));
  s.got({t: 'slpos', d: 'other', i: 0, f: 0}); assert.ok(s.body.scrollTop > 100, 'a place in another document is ignored');
});
test('a reconnect with the same document keeps the place; strange values do no harm', () => {
  const s = room(false, 1000, 600); s.got({t: 'sldoc', d: 'abc', a: [A4, A4]}); s.got({t: 'slpos', d: 'abc', i: 1, f: 0.5}); const top = s.body.scrollTop;
  s.got({t: 'sldoc', d: 'abc', a: [A4, A4]}); assert.equal(s.body.scrollTop, top);
  for (const m of [{t: 'sldoc'}, {t: 'sldoc', d: '<b>', a: []}, {t: 'slpos', d: 'abc', i: 99, f: 'x'}, {t: 'slpos', d: 'abc', i: -4, f: 9}]) assert.doesNotThrow(() => s.got(m));
  assert.equal(s.get.slides().length, 2);
});
test('the student never moves the teacher; only a missing page may be asked for', () => {
  const s = room(false, 1000, 600); s.got({t: 'sldoc', d: 'abc', a: [WIDE, WIDE, WIDE]}); s.body.scrollTop = 700; s.body.on.scroll.forEach(f => f()); s.run();
  assert.equal(s.SL.key, 'p:abc:2', 'own page number'); assert.deepEqual([...new Set(s.log.map(m => m.t))], ['slneed']);
  const t = room(true, 1000, 600); t.got({t: 'slopen', on: true}); t.got({t: 'slpos', d: 'abc', i: 1, f: 0}); assert.equal(t.open.scr, false);
});
test('opening a file first ends a shared screen, and only then opens the panel', () => {
  const read = code.slice(code.indexOf('readPdf = function'), code.indexOf('function full()'));
  assert.ok(read.indexOf('stopShare()') > 0 && read.indexOf('stopShare()') < read.indexOf('openIt()'));
  assert.match(html, /case "sldoc": case "slopen": case "slpos": case "slneed":/);
});
