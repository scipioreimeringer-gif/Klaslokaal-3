// v200: only the student's microphone is recorded and transcribed.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {formatDialogue, isStudentOnly, studentLines} from '../../lib/transcript.ts';
import {parseUtterances, speakersKnown, studentOnly} from '../../lib/analysis/core.ts';
import {runPipeline} from '../../lib/analysis/pipeline.ts';
const read = f => readFileSync(f, 'utf8'); const h = read('public/legacy/index.html');
const code = h.slice(h.indexOf('OPNAME (v27)'), h.indexOf('function recRecover'));

/* runs the real recorder code of the classroom with fake browser parts */
function classroom(remote) {
  const made = [], connected = [], uploads = [], toasts = [], sent = [];
  class Recorder { constructor(s, o) { this.stream = s; this.o = o; this.state = 'inactive'; made.push(this); } start() { this.state = 'recording'; }
    stop() { this.state = 'inactive'; this.ondataavailable({data: new Blob(['x'])}); this.onstop(); } static isTypeSupported() { return true; } }
  class Ctx { constructor() { this.state = 'running'; } createMediaStreamDestination() { return {stream: {}}; } createMediaStreamSource(s) { return {connect: () => connected.push(s.tracks[0])}; } close() {} }
  const stream = name => ({getAudioTracks: () => name ? [name] : []});
  const bridge = {role: 'teacher', studentId: 's1', uploadRecording: async (blob, meta, tracks) => { uploads.push({blob, meta, tracks}); return {ok: true}; }};
  const el = {hidden: false, classList: {toggle() {}}, querySelector: () => null};
  const body = `var local = L, remoteStreams = R; /*${code.replace(/^OPNAME/, '')}
    return {REC, recStart, recStop, recAddStream};`;
  const api = new Function('L', 'R', 'window', 'MediaRecorder', 'MediaStream', '$', 'document', 'toast', 'send', 'bridge', 'indexedDB', 'IDBKeyRange', body)(
    stream('docent'), remote === undefined ? {} : {a: stream(remote)}, {AudioContext: Ctx, MediaRecorder: Recorder}, Recorder, class { constructor(t) { this.tracks = t; } },
    () => el, {body: el}, t => toasts.push(t), m => sent.push(m.t), () => bridge, {open() { throw new Error('none'); }}, {});
  return {api, made, connected, uploads, toasts, sent, stream};
}
test('classroom: one recorder with only the student; the teacher is never connected', async () => {
  const c = classroom('leerling'); c.api.REC.aiS = c.api.REC.aiT = 'now'; c.api.recStart();
  assert.deepEqual(c.connected, ['leerling']); assert.equal(c.made.length, 1); assert.ok(c.sent.includes('recon'));
  assert.equal(c.api.recAddStream(c.stream('docent'), 'teacher'), false);
  assert.equal(c.api.recAddStream(c.stream('opnieuw'), 'student'), true, 'student reconnects during the recording');
  assert.deepEqual(c.connected, ['leerling', 'opnieuw']);
  c.api.recStop(); clearTimeout(c.api.REC.maxT); await new Promise(r => setTimeout(r, 5));
  assert.equal(c.uploads.length, 1); assert.equal(c.uploads[0].meta.studentOnly, true); assert.equal(c.uploads[0].tracks, null);
});
test('classroom: no microphone of the student = no recording', () => {
  for (const r of [undefined, '']) { const c = classroom(r); c.api.recStart(); assert.equal(c.made.length, 0); assert.equal(c.api.REC.on, false); assert.ok(c.sent.includes('recoff')); }
});
test('consent texts say that only the student is recorded, in every language', () => {
  assert.match(h, /alleen de microfoon van je leerling\. Jouw stem wordt niet opgenomen/); assert.match(h, /Alleen jouw microfoon wordt opgenomen, niet de stem van je docent/);
  const w = {}; new Function('window', read('public/legacy/i18n.js'))(w);
  for (const k of ['maken van deze les. Alleen jouw', 'opgenomen, en alleen de microfoon', 'Opname gestart (alleen', 'Geen microfoon van je leerling']) {
    const key = Object.keys(w.KLAS_I18N).find(x => x.startsWith(k)); assert.ok(key && h.includes(key.slice(0, 60)), k); assert.equal(w.KLAS_I18N[key].filter(Boolean).length, 5); }
});
test('storage: the one file is marked as the student track; older recordings are not', () => {
  assert.equal(isStudentOnly({storage_path: 'a', student_track_path: 'a'}), true);
  assert.equal(isStudentOnly({storage_path: 'a', student_track_path: 'b'}), false); assert.equal(isStudentOnly({storage_path: 'a'}), false);
  const b = read('lib/classroomBridge.ts'); assert.match(b, /if \(meta\.studentOnly\) trackPaths\.student_track_path = path;/); assert.match(b, /filter\(p => p !== path\)/);
  const r = read('lib/server/analysisRunner.ts'); assert.match(r, /if \(!transcript && r && !only\)/, 'a failed transcription is not paid for twice');
});
const text = formatDialogue(studentLines([{start: 3, end: 6, text: 'Ik heb gisteren naar school gegaan.'}, {start: 9, end: 10, text: ' . '}, {start: 70, end: 74, text: 'Morgen ik ga naar de markt.'}]));
test('transcript with only the student: speaker is certain, errors keep their certainty', async () => {
  const utts = parseUtterances(text); assert.equal(utts.length, 2); assert.ok(studentOnly(utts) && speakersKnown(utts));
  assert.equal(speakersKnown(parseUtterances('LEERLING: hallo daar\nONBEKEND: dag hoor')), false); assert.equal(speakersKnown(parseUtterances('DOCENT: hallo')), false);
  const run = async t => { const prompts = [], parts = []; let doc;
    const ask = async (step, schema, system) => { prompts.push(system); return step === 'chunk'
      ? {errors: [{utterance_id: 'u1', original: 'heb gisteren naar school gegaan', corrected: 'ben gisteren naar school gegaan', category: 'Hebben of zijn', topic: null, kind: 'error', certainty: 'certain', type: 'conjugation', why: 'x', word: '', word_en: ''}], covered: [], positives: [], new_words: []}
      : {report: {summary: 's', covered: [], went_well: [], focus: [], next_lesson: ''}, explanations: [], suggestions: [], later_note: '', source_quality: 'good', quality_note: ''}; };
    const store = {parts: async () => parts, savePart: async (index, status, result) => { parts.push({index, status, result, attempts: 1}); }, stage: async () => {}, saveDraft: async () => {}, loadDraft: async () => null, saveHomework: async () => null, finish: async d => { doc = d; }, fail: async (s, m) => { throw new Error(m); }};
    await runPipeline({utterances: parseUtterances(t), lessonDate: '2026-12-28', targetLang: 'nl', targetName: 'Dutch', uiName: 'Dutch', level: 'A1', notes: '', board: '', lessonGoals: [], topics: [], history: [], isTest: false, noHomework: true, guide: ''}, ask, store);
    return {prompts, doc}; };
  const a = await run(text);
  assert.equal(a.doc.student_only, true); assert.equal(a.doc.speakers_separated, true); assert.equal(a.doc.errors[0].certainty, 'certain'); assert.ok(a.prompts.every(p => /only the student was recorded/i.test(p)));
  const b = await run('LEERLING: Ik heb gisteren naar school gegaan.\nDOCENT: Ben gegaan.');
  assert.equal(b.doc.student_only, undefined); assert.ok(b.prompts.every(p => !/only the student was recorded/i.test(p)), 'older recordings keep their prompts');
});
test('privacy page says the same', () => { const p = read('lib/legal/privacy.ts'); assert.match(p, /not the teacher’s voice/); assert.match(p, /niet de stem van de docent/); });
