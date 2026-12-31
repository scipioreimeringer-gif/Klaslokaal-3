// v261: the teacher sees how good the student's connection is, with the mouse (or a tap) on the student's picture.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const html = read('public/legacy/index.html'), from = html.slice(html.indexOf('v261: HOW GOOD')), block = from.slice(0, from.indexOf('\n})();'));
const fn = name => { const i = block.indexOf('function ' + name + '('); let d = 0, j = block.indexOf('{', i); do { if (block[j] === '{') d++; if (block[j] === '}') d--; j++; } while (d); return block.slice(i, j); };
const {rate, read: stats} = new Function(fn('rate') + fn('read') + ';return {rate,read}')();
const run = (step, n = 7) => Array.from({length: n}, (_, i) => ({t: i * 2000, got: 500 + i * 200, lost: 0, frz: 0, rtt: 230, jit: 5, ...step(i)}));

test('the word follows delay, loss, a picture that stands still and silence', () => {
  assert.equal(rate([]).lvl, -1); assert.equal(rate(run(() => ({}), 1)).lvl, -1);
  assert.equal(rate(run(() => ({}))).lvl, 3);                                  // Europe - Brazil: a normal delay
  assert.equal(rate(run(i => ({lost: i * 11}))).lvl, 2); assert.equal(rate(run(i => ({lost: i * 50}))).lvl, 1);
  assert.equal(Math.round(rate(run(i => ({lost: i * 50}))).loss), 20);
  assert.equal(rate(run(() => ({rtt: 460}))).lvl, 2); assert.equal(rate(run(() => ({rtt: 900}))).lvl, 1);
  assert.equal(rate(run(() => ({rtt: null}))).lvl, 3); assert.equal(rate(run(() => ({rtt: null}))).rtt, null);
  assert.equal(rate(run(i => ({frz: i * .2}))).lvl, 2); assert.equal(rate(run(i => ({frz: i * .6}))).lvl, 1);
  assert.equal(rate(run(i => ({got: 500 + Math.min(i, 4) * 200}))).lvl, 0);    // nothing arrives any more
  assert.equal(rate(run(() => ({got: 0}))).lvl, 3);                            // no microphone or camera at all is not a lost connection
  assert.equal(rate(run(i => ({lost: 9 - i}))).loss, 0);                       // a packet that still arrives lowers the counter
});
test('the route in use is read, with the other numbers of the call as a fallback', () => {
  const inb = {type: 'inbound-rtp', kind: 'audio', packetsReceived: 10, packetsLost: 1, jitter: .02}, vid = {type: 'inbound-rtp', kind: 'video', packetsReceived: 30, packetsLost: 2, totalFreezesDuration: 1.5};
  const a = stats([{type: 'candidate-pair', id: 'x', nominated: true, state: 'succeeded', currentRoundTripTime: 9}, {type: 'transport', selectedCandidatePairId: 'y'}, {type: 'candidate-pair', id: 'y', state: 'succeeded', currentRoundTripTime: .2}, inb, vid]);
  assert.deepEqual([a.got, a.lost, a.frz, a.rtt, a.jit], [40, 3, 1.5, 200, 20]);
  assert.equal(stats([{type: 'remote-inbound-rtp', roundTripTime: .1}, inb]).rtt, 100); assert.equal(stats([inb]).rtt, null);
});
test('teacher only, it only reads the call, and every text is translated', () => {
  assert.match(block, /if\(!isT \|\|/);
  assert.doesNotMatch(block, /\bsend\(|sendBig|getUserMedia|replaceTrack|setParameters|srcObject|\.close\(|new Peer|store\(/);
  const i18n = read('public/legacy/i18n.js');
  for (const s of ['Verbinding meten...', 'Verbinding valt weg', 'Slechte verbinding', 'Matige verbinding', 'Goede verbinding', 'Vertraging {0} ms', '{0}% komt niet aan', 'Beeld hapert', 'Dit kan ook aan je eigen internet liggen.']) {
    assert.ok(block.includes('"' + s + '"'), s); assert.ok(i18n.includes('"' + s + '":'), s);
  }
});
