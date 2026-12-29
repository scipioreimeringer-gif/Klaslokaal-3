// v222: only words of the lesson language on the cards ("krekel" and "trip" stood in a Portuguese list).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inLanguage, isForeign, markForeign, turned} from '../../lib/vocab/language.ts';
import {checkBatch, detectPages} from '../../lib/vocab/detect.ts';
import {mergeChunks} from '../../lib/analysis/core.ts';
import {practisable} from '../../lib/vocab/unit.ts';
import {loadBank} from '../../lib/wordbank/index.ts';
import {FIXED_LANGS} from '../../lib/wordex/langs.ts';
import {PT_WORDS} from '../../lib/wordex/bankPt.ts';

const src = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');

test('v222: the words the owner found are no Portuguese words; real and borrowed words stay', () => {
  for (const w of ['krekel', 'trip', 'drill', 'share', 'heel hook', 'time-out', 'de krekel', 'a trip', 'Krekel']) assert.equal(isForeign(w, 'pt'), true, w);
  for (const w of ['grilo', 'moleza', 'pavê', 'desculpinha', 'graudar', 'vibração / vibe', 'meme', 'feedback', 'trailer', 'sparring', 'hostel', 'home office', 'show', 'Jiu-Jitsu', 'IBJJF', 'Olinda', 'à noite', 'ar condicionado', 'pode', 'de', 'as', 'e-mail', '100 quilos', '', '?']) assert.equal(isForeign(w, 'pt'), false, w);
});
test('v222: every language', () => {
  const no = {nl: 'grilo, share, viagem, Schmetterling', en: 'krekel, fiets, saudade', es: 'krekel, trip, fiets', fr: 'krekel, fiets, viagem', de: 'krekel, share, saudade'};
  const yes = {nl: 'krekel, weekend, meeting, de fiets, zich vergissen, bureau, niveau', en: 'cricket, trip, café, to share', es: 'grillo, el fútbol, software, la cola', fr: 'grillon, hier, le week-end, parking', de: 'Grille, das Handy, Computer'};
  for (const l in no) for (const w of no[l].split(', ')) assert.equal(isForeign(w, l), true, l + ' ' + w);
  for (const l in yes) for (const w of yes[l].split(', ')) assert.equal(isForeign(w, l), false, l + ' ' + w);
  assert.equal(isForeign('krekel', 'xx'), false);   // an unknown language is never judged
});
test('v222: no word of our own lists is left out', async () => {
  const lists = {nl: (await loadBank('nl')).map(x => x.term), pt: [...(await loadBank('pt')).map(x => x.term), ...PT_WORDS.map(x => x.word)]};
  for (const l in FIXED_LANGS) lists[l] = [...(lists[l] || []), ...FIXED_LANGS[l].words.map(x => FIXED_LANGS[l].listed?.(x.word) || x.word)];
  assert.deepEqual(Object.keys(lists).sort(), ['de', 'en', 'es', 'fr', 'nl', 'pt']);
  for (const l in lists) assert.deepEqual(lists[l].filter(w => isForeign(w, l)), [], l);
});
test('v222: a pair that stands the wrong way round is turned, only when that is certain', () => {
  assert.equal(turned('krekel', 'grilo', 'pt'), 'grilo'); assert.equal(turned('trip', 'viagem', 'pt'), 'viagem');
  assert.equal(turned('krekel', 'cricket (Dutch)', 'pt'), ''); assert.equal(turned('trip', 'trip; journey', 'pt'), ''); assert.equal(turned('grilo', 'krekel', 'pt'), '');
  const r = inLanguage([{term: 'krekel', translation: 'grilo'}, {term: 'trip', translation: ''}, {term: 'moleza', translation: 'easy peasy'}], 'pt');
  assert.deepEqual(r.ok, [{term: 'grilo', translation: 'krekel', seen: ['krekel']}, {term: 'moleza', translation: 'easy peasy'}]); assert.deepEqual(r.out.map(w => w.term), ['trip']);
});
test('v222: canvas: turned or left out, also when no AI check is needed', async () => {
  const html = ['krekel = grilo', 'trip', 'viagem = trip'].map(x => `<div data-t="p">${x}</div>`).join('');
  const never = async () => { throw new Error('no AI needed'); };
  const r = await detectPages([{title: '', html}], {existing: [], scanned: new Set(), targetName: 'Portuguese', explainName: 'English', explainCode: 'en', targetCode: 'pt', level: 'A1', ask: never});
  assert.deepEqual(r.suggestions.map(w => [w.term, w.translation]), [['grilo', 'krekel'], ['viagem', 'trip']]); assert.equal(r.aiCalls, 0);
  const b = await checkBatch([{term: 'trip', translation: '', example: '', page: '', kind: 'word', reason: 'list'}], {targetName: 'Portuguese', explainName: 'English', targetCode: 'pt', level: 'A1', ask: never});
  assert.deepEqual(b.kept, []); assert.deepEqual(b.dropped.map(w => w.term), ['trip']);
});
test('v222: the lesson report leaves the word out', () => {
  const word = term => ({term, translation: 'x', kind: 'word', status: 'introduced'}), utts = [{id: 'u1', speaker: 'student', start: 0, text: 'Eu vi um krekel'}];
  const r = mergeChunks([{errors: [], covered: [], positives: [], new_words: [word('krekel'), word('grilo'), word('trip')]}], utts, {topics: [], studentLevel: 'A1', todayTopicIds: [], history: [], lang: 'pt', foreign: t => isForeign(t, 'pt')});
  assert.deepEqual(r.vocabulary.map(w => w.term), ['grilo']);
});
test('v222: stored words are marked, not removed; what someone typed on purpose stays', () => {
  const rows = [{term: 'krekel', source: 'ai'}, {term: 'krekel', source: 'teacher'}, {term: 'trip', source: 'student'}, {term: 'grilo', source: 'canvas'}, {term: 'trip', source: 'canvas', lang: 'en'}];
  const m = markForeign(rows, 'pt'); assert.equal(m.length, 5); assert.deepEqual(m.map(w => !!w.foreign), [true, false, false, false, false]);
  assert.equal(practisable(m, 'pt').length, 4);
});
test('v222: the big list stays on the server', () => {
  for (const f of ['components/Learning.tsx', 'components/WordSession.tsx', 'components/Games.tsx', 'components/DailyPractice.tsx', 'components/WordExercises.tsx', 'lib/learning.ts', 'lib/vocab/unit.ts', 'lib/vocab/core.ts', 'lib/analysis/core.ts']) assert.doesNotMatch(src(f), /from '[^']*vocab\/language(Data)?(\.ts)?'/, f);
});
