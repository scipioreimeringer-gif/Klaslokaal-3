// v216: the daily exercises for German, with fixed sentences and without AI, and made-up lessons whose mistakes must come back.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {categoryKey} from '../../lib/analysis/core.ts';
import {notAnError} from '../../lib/exercise.ts';
import {DE} from '../../lib/wordex/bankDe.ts';
import {allFormsDe, build, isSein, ppForm} from '../../lib/wordex/deverb.ts';
import {EXPLAIN_ASK, fixedExercise, pickFixedWords, specOf} from '../../lib/wordex/fixed.ts';
import {bankFor, isFixed, toExercise} from '../../lib/wordex/bank.ts';
import {judge, nearText} from '../../lib/wordex/check.ts';
import {ownWords} from '../../lib/wordex/langs.ts';
import {lessonFocus, topicOf, wordsIn} from '../../lib/wordex/mistakes.ts';
import {meaningIn} from '../../lib/wordex/meanings.ts';
import {wordExercise, wordsForLevel} from '../../lib/wordex/session.ts';
import {DE_ON, HINTS, TOPICS} from '../../lib/wordex/topics.ts';
import {answerVariants} from '../../lib/quiz.ts';
import {sentenceSet} from '../../lib/practice.ts';
import {withSentence} from '../../lib/wordex/example.ts';
import {M} from '../../lib/i18n/messages.ts';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), read = f => readFileSync(path.join(root, f), 'utf8');
const T = TOPICS.filter(t => t.lang === 'de'), all = DE.rows.map(b => b.nr), ex = s => fixedExercise(DE.rows.find(b => b.text.includes(s)), DE);

test('verb forms: strong verbs, an extra e, loose parts, the participle with haben or sein', () => {
  assert.deepEqual([['fahren', 'du'], ['arbeiten', 'du'], ['öffnen', 'er'], ['heißen', 'du'], ['lernen', 'ihr'], ['laden', 'er'], ['sein', 'ihr'], ['können', 'ich']].map(([v, s]) => build(v, 'pres', s)), ['fährst', 'arbeitest', 'öffnet', 'heißt', 'lernt', 'lädt', 'seid', 'kann']);
  assert.deepEqual(['kaufen', 'einladen', 'bezahlen', 'telefonieren', 'antworten', 'aufräumen', 'verlieren'].map(ppForm), ['gekauft', 'eingeladen', 'bezahlt', 'telefoniert', 'geantwortet', 'aufgeräumt', 'verloren']);
  assert.deepEqual([build('anrufen', 'pres', 'ich'), build('ankommen', 'sub', 'er'), build('gehen', 'past', 'wir'), build('können', 'konj2', 'Sie', {ask: true}), build('sein', 'konj1', 'er'), build('gehen', 'pquam', 'er'), build('nehmen', 'kperf', 'wir')], ['rufe', 'ankommt', 'gingen', 'könnten Sie', 'sei', 'gegangen war', 'genommen hätten']);
  assert.deepEqual([['geben', 'du'], ['fahren', 'du'], ['lesen', 'ihr'], ['sein', 'ihr'], ['essen', 'du']].map(([v, s]) => build(v, 'imp', s)), ['gib', 'fahr', 'lest', 'seid', 'iss']); assert.ok(isSein('umziehen') && !isSein('anrufen')); assert.ok(allFormsDe('fahren').includes('fahrt'));
});
test('twelve sentences per topic, the form of the rule, one clear answer', () => {
  assert.equal(T.length, 66); assert.deepEqual(all, Array.from({length: 792}, (_, i) => i + 10001)); assert.equal(new Set(DE.rows.map(b => b.text)).size, 792); assert.ok(DE.rows.every(b => b.nl && T.some(t => t.code === b.topic)));
  for (const t of T) { assert.equal(DE.rows.filter(b => b.topic === t.code).length, 12, t.code); assert.ok(isFixed(t.code)); assert.match(t.code, /^[a-z]{2}-[a-z]+$/); }
  for (const b of DE.rows) { const e = toExercise(b), a = e.answers[0][0], v = specOf(b, DE.rules[b.topic]); assert.deepEqual(e, fixedExercise(b, DE));
    if (v) assert.ok(e.answers.some(x => x[0] === DE.verb(v)), `${b.text} ${DE.verb(v)}`);
    assert.equal(judge([a], e), 'correct', b.text); assert.match(e.sentence, /[.?!]$/); assert.equal(e.sentence.split('___').length, 2); assert.ok(e.instruction.length <= 200 && e.variant === 'vast-' + b.nr); for (const h of e.hints) assert.ok(HINTS[h], h);
    if (b.help.startsWith('o:')) assert.equal(b.help.slice(2).replace(/\//g, ' ').split(' ').sort().join(' '), a.split(' ').sort().join(' '), b.text);
    if (e.options.length) { assert.equal(e.options.length, 3, b.text); assert.equal(new Set(e.options).size, 3, b.text); assert.ok(e.options.includes(a), b.text); for (const o of e.options.filter(x => x !== a)) assert.equal(judge([o], e), 'wrong', `${b.text} ${o}`); }
    else { assert.notEqual(a, e.cue, b.text); for (const f of e.forms.filter(x => !e.answers.some(y => y[0].toLowerCase() === x.toLowerCase()))) assert.ok(['wrong', 'near'].includes(judge([f], e)), `${b.text} ${f}`); } }
  const c = DE.rows.map(b => fixedExercise(b, DE)).filter(e => e.options.length); assert.ok(c.filter(e => e.options[0] === e.answers[0][0]).length < c.length * 0.45, 'the right one is not always first');
});
test('ss and ue are right, a missing umlaut is a mistake, another tense is a good sentence', () => {
  const f = ex('Mein Vater {fährt}'); assert.equal(judge(['faehrt'], f), 'correct'); assert.equal(judge(['fahrt'], f), 'wrong'); assert.equal(judge(['fuhr'], f), 'near'); assert.equal(nearText(['fuhr'], f).a[0], 'Präsens');
  assert.equal(judge(['heisst du'], ex('Wie {heißt du}')), 'correct'); assert.equal(judge(['Bucher'], ex('{Bücher}')), 'wrong'); assert.equal(judge(['konnten Sie'], ex('{könnten Sie} mir')), 'wrong'); assert.equal(judge(['gegessen hat'], ex('{gegessen hatte}')), 'wrong'); assert.ok(!(ex('Ich {lerne} seit').extra.near || []).length, 'no past next to seit');
  assert.equal(notAnError('er fahrt', 'er fährt', 'de'), null); assert.ok(notAnError('ich heisse', 'ich heiße', 'de'));
});
test('the switch, the level of the learner and the SQL', () => {
  for (const t of T) assert.equal(t.ready, DE_ON, t.code); assert.equal(DE.approved.length, DE_ON ? 892 : 0);
  assert.ok(bankFor('de-present', 'A1', all).every(b => b.level === 'A1')); assert.ok(bankFor('de-particle', 'C1', all).length === 12);
  const sql = read('supabase/v216.sql'); for (const t of T) assert.ok(sql.includes(`('${t.code}', 'de', '${t.title}'`), t.code); assert.doesNotMatch(sql, /\b(drop|delete|truncate)\b/i);
});
test('own words: with or without the article, and nothing goes to the AI', async () => {
  assert.deepEqual(DE.words.map(w => w.nr), Array.from({length: 100}, (_, i) => i + 10851)); assert.equal(new Set(DE.words.map(w => w.word)).size, 100); for (const w of DE.words) for (const l of ['en', 'pt', 'es', 'fr']) assert.ok(meaningIn('de', w.word, l), `${w.word} ${l}`);
  const own = [{id: 'b', term: 'das Bett', translation: 'het bed'}, {id: 's', term: 'schlafen', translation: 'slapen'}, {id: 'x', term: 'das Einhorn', translation: 'de eenhoorn'}]; assert.deepEqual(pickFixedWords(DE, own, 9, []).map(e => e.vocab_id), ['b', 's']); assert.ok(ownWords('de'));
  for (const w of DE.words) assert.equal(/^(der|die|das) /.test(DE.listed(w.word)), /^[A-ZÄÖÜ]/.test(w.word), w.word);   // every noun on a card has its article
  const l = await wordsForLevel('de', 'A1', [], 30, 's'); assert.ok(l.some(x => /^das /.test(x.term) && x.pos === 'noun')); for (const x of l) assert.ok(wordExercise('de', {id: 'x', ...x}).variant.startsWith('vast-'), x.term);
  const e = wordExercise('de', own[2]); assert.equal(e.sentence, 'Auf Deutsch: ___'); assert.deepEqual(e.answers, [['Einhorn'], ['das Einhorn']]);
});
test('made-up lessons: every mistake finds its topic, by its own name and by the wide name of the report', () => {
  const dir = path.join(root, 'tests/fixtures/lesfouten'), files = readdirSync(dir).filter(f => /^de\d?\.txt$/.test(f)); assert.equal(files.length, 3); let n = 0; const met = new Set();
  for (const f of files) for (const l of read('tests/fixtures/lesfouten/' + f).split('\n').filter(x => x && !x.startsWith('#') && x.includes('|'))) { const [line, original, corrected, name, , expect] = l.split('|'), {key, label} = categoryKey(name); n++; met.add(expect);
    assert.ok(line.toLowerCase().includes(original.toLowerCase()), l); assert.equal(notAnError(original, corrected, 'de'), null, l); for (const category of [name, label]) assert.equal(topicOf({original, corrected, category, category_key: key}, 'de') || '-', expect, `${original} (${category})`); }
  assert.ok(n >= 100 && met.size >= 40, `${n} ${met.size}`); for (const t of met) assert.ok(t === '-' || T.some(x => x.code === t), t);
});
test('the mistakes made most come first, with the words of the learner', () => {
  const e = (original, corrected, category, category_key, repeats = 1) => ({id: original, original, corrected, category, category_key, repeats, lesson_date: '2026-12-28'});
  const f = lessonFocus([e('der Haus', 'das Haus', 'Lidwoorden', 'articles'), e('mit den Bus', 'mit dem Bus', 'Naamvallen', 'cases', 3)], [{id: 'h', term: 'das Haus', translation: 'huis'}], '2026-12-29', new Map(), 'de'); assert.deepEqual(f.map(x => x.topic), ['de-dative', 'de-article']); assert.deepEqual(f[1].words, ['h']);
  assert.deepEqual(wordsIn({original: 'er fahrt', corrected: 'er fährt'}, 'de-strong', [{id: 'f', term: 'fahren', translation: 'rijden'}]), ['f']);
});
test('every explanation, hint, title and instruction has its translations', () => {
  const texts = new Set([EXPLAIN_ASK, ...T.map(t => t.title), ...Object.values(DE.rules).map(r => r.why)]); for (const b of DE.rows) { const e = fixedExercise(b, DE); texts.add(e.instruction); for (const h of e.hints) texts.add(h).add(HINTS[h]); }
  for (const k of texts) assert.equal(M[k]?.length, 5, k);
});
test('games: a German word is also right without its article', () => {
  assert.deepEqual([['der Käse', 'Käse'], ['sich beeilen', 'beeilen'], ['el queso', 'queso'], ["l'eau", 'eau'], ['de kaas', 'kaas'], ['to eat', 'eat']].map(([a, b]) => answerVariants(a).includes(b)), Array(6).fill(true)); assert.ok(!answerVariants('der Käse').includes('das Käse') && !answerVariants('derselbe').includes('selbe'));
  const [x] = sentenceSet(withSentence([{id: '1', term: 'der Harzer Käse', translation: 'kaas', example: 'Ich esse gern Harzer Käse.', source: 'teacher'}], 'de'), 'de', 'A2', 5, 1); assert.deepEqual([x.prompt, x.answers], ['Ich esse gern _____.', ['Harzer Käse']]);
});
test('the games of German: nouns with their article, a real person at a verb, no fixed wrong sentences yet', async () => {
  const {gameGrammar, gameWords} = await import('../../lib/wordex/gameBank.ts'), words = gameWords('de', 'en'), items = gameGrammar('de');
  assert.equal(words.length, 100); assert.ok(words.some(w => w.term === 'der Käse')); assert.ok(items.length > 700); assert.ok(items.every(x => x.answers.length && x.kind !== 'correct'));
  assert.deepEqual([...new Set(items.filter(x => x.verb).map(x => x.person))].sort(), ['du', 'er / sie / es', 'ich', 'ihr', 'sie', 'wir']);
});
