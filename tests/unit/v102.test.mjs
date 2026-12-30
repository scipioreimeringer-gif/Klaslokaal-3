// v102: didactic quality of exercises (daily route, games, homework) for all six languages — fixed-width blanks,
// no ambiguous gaps, every correct answer accepted ("correct, but here we practise …"), word tiles for word order,
// full verb information with conjugation, natural sentences, instructions in the explanation language.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {normalizeGaps, gapCount, gapParts, judge, sentenceTiles, shuffleTiles, orderTiles, promptTiles, sameWords, ambiguityIssue, isFunctionWord, verbMeaning, tenseLabel} from '../../lib/exercise.ts';
import {checkText, normAnswer} from '../../lib/answers.ts';
import {grammarBank, _resetGrammarCache} from '../../lib/grammar.ts';
import {buildDaily, checkAnswer} from '../../lib/daily.ts';
import {invalidReason, toQuestion, applyReview, payloadOf, BANK_QV} from '../../lib/dailyAi.ts';
import {itemProblem, templateFor, QUALITY_RULES, NATURAL_RULES} from '../../lib/homework/templates.ts';
import {conjugationSet} from '../../lib/practice.ts';
import {M} from '../../lib/i18n/messages.ts';
const root = path.resolve(import.meta.dirname, '../..');
const read = f => readFileSync(path.join(root, f), 'utf8');

test('blanks: every gap is the same "___" — never the answer length, letters or one underscore per letter', () => {
  assert.equal(normalizeGaps('Ik _ _ _ _ naar huis en ________ ok'), 'Ik ___ naar huis en ___ ok');
  assert.equal(gapCount('Eu ___ (ir) ao cinema.'), 1);
  assert.deepEqual(gapParts('Eu ______ ao cinema.'), ['Eu ', ' ao cinema.']);
  assert.equal(ambiguityIssue({kind: 'fill', prompt: 'Ontem eu f___ ao cinema. (ir)', answer: 'fui'}, 'pt'), 'gap reveals the answer length');
  assert.equal(ambiguityIssue({kind: 'fill', prompt: 'Ontem eu ___ (3 letras) ao cinema. (ir)', answer: 'fui'}, 'pt'), 'gap reveals the answer length');
  // one shared component renders the blank everywhere (daily route, quiz, typing games, homework)
  assert.match(read('components/ExerciseBits.tsx'), /<span className="gap">/);
  for (const f of ['components/DailyPractice.tsx', 'components/Learning.tsx']) assert.match(read(f), /<Gapped text=/, f);
  assert.match(read('app/style.css'), /\.gap\{display:inline-block;width:4\.5em/);
  assert.doesNotMatch(read('components/Learning.tsx'), /\{1\} letters/, 'the typing game no longer shows the letter count');
});

test('ambiguity gate: an open gap needs a cue (base form, translation or word bank); grammar words may go without', () => {
  const amb = 'ambiguous gap: no cue (base form, translation or word bank)';
  assert.equal(ambiguityIssue({kind: 'fill', prompt: 'Hoje não colocaram ___ no quarto.', answer: 'ar condicionado'}, 'pt'), amb, 'the owner\'s example');
  assert.equal(ambiguityIssue({kind: 'fill', prompt: 'Hoje não colocaram ___ no quarto. (airco)', answer: 'ar condicionado'}, 'pt'), null, 'a translation makes it clear');
  assert.equal(ambiguityIssue({kind: 'fill', prompt: 'Eu moro ___ Holanda.', answer: 'na'}, 'pt'), null, 'contraction: answerable from the sentence');
  for (const [l, a] of [['nl', 'het'], ['en', 'the'], ['es', 'del'], ['fr', 'au'], ['de', 'dem'], ['pt', 'à']]) assert.ok(isFunctionWord(a, l), l + ' ' + a);
  assert.ok(!isFunctionWord('condicionado', 'pt') && !isFunctionWord('Hund', 'de'));
  assert.equal(ambiguityIssue({kind: 'fill', prompt: 'Ik ___ (werken) thuis.', answer: 'werken'}, 'nl'), 'cue gives the answer');
  assert.equal(ambiguityIssue({kind: 'fill', prompt: 'Ik ___ (werken) en ___ thuis.', answer: 'werk'}, 'nl'), 'fill needs one gap');
  assert.equal(ambiguityIssue({kind: 'mc', prompt: 'Kies: fui', answer: 'fui', options: ['fui', 'foi', 'vou', 'ia'], instruction: 'Choose fui'}, 'pt'), 'instruction gives the answer');
  // AI bank gate + homework gate use the same checks
  const q = {target: 'T1', kind: 'fill', prompt: 'Hoje não colocaram ___ no quarto.', instruction: 'Vocabulário', options: [], answer: 'ar condicionado', accept: [], explanation: 'x', example: 'y', cue: '', verb: {infinitive: '', meaning: '', tense: '', person: ''}, other_correct: []};
  assert.equal(invalidReason(q, {lang: 'pt'}), amb);
  assert.equal(invalidReason({...q, cue: 'airco'}, {lang: 'pt'}), null);
  assert.equal(invalidReason({...q, other_correct: ['ar condicionado']}, {lang: 'pt', cue: 'x'}) !== null, true);
  assert.equal(itemProblem({type: 'fill_in', prompt: 'Hoje não colocaram ___ no quarto.', options: [], answer: 'ar condicionado'}, {lang: 'pt'}), 'onduidelijke invulplek: geen grondvorm of vertaling tussen haakjes');
  assert.equal(itemProblem({type: 'fill_in', prompt: 'Hoje não colocaram ___ (airco) no quarto.', options: [], answer: 'ar condicionado'}, {lang: 'pt'}), '');
  assert.ok(QUALITY_RULES.some(r => /WHICH word is meant/.test(r)) && QUALITY_RULES.some(r => /exactly "___"/.test(r)));
});

test('answers: punctuation, capitals and spacing never count; a correct other construction is "other", never plain wrong', () => {
  assert.equal(checkText('eu vou, mais tarde!', ['Eu vou mais tarde.']), 'correct');
  assert.equal(normAnswer('L’eau, c\'est «bon».'), "l'eau c'est bon");
  assert.equal(judge('Eu vou à tarde', ['Eu vou mais tarde.'], ['Eu vou à tarde.']), 'other');
  assert.equal(judge('eu vou mais tarde', ['Eu vou mais tarde.'], ['Eu vou à tarde.']), 'correct');
  assert.equal(judge('Eu vou amanhã', ['Eu vou mais tarde.'], ['Eu vou à tarde.']), 'wrong');
  // built-in: "Eu ___ ao supermercado todos os dias" (presente) — "ia" is correct Portuguese → told so, one more try
  _resetGrammarCache();
  const g = grammarBank('pt').find(x => x.key === 'gr:pt:fi:ir:pres:0');
  assert.equal(g.prompt, 'Eu _____ ao supermercado todos os dias.');
  assert.equal(checkAnswer({kind: 'fill', answers: g.answers, other: g.other}, 'ia'), 'other');
  assert.equal(checkAnswer({kind: 'fill', answers: g.answers, other: g.other}, 'vou'), 'correct');
  const p = read('components/DailyPractice.tsx');
  assert.match(p, /if \(r === 'other'\)/);
  assert.match(p, /hint !== null && !other\) answer\(true, withHint\(\), false, \{text\}\)/, 'after "other" the right answer is simply correct'); assert.match(p, /Wat je schrijft is correct, maar hier oefenen we iets anders/);
  // the AI review keeps such answers apart from accept
  const base = {target: 'T1', kind: 'fill', prompt: 'Amanhã eu ___ (ir) ao cinema.', instruction: 'x', options: [], answer: 'vou', accept: [], explanation: 'x', example: 'y', cue: '', verb: {infinitive: 'ir', meaning: 'gaan', tense: 'presente', person: 'eu'}, other_correct: []};
  const r = applyReview([base], [{index: 0, ok: true, also_correct: [], correct_but_other: ['vou ir'], reason: ''}]);
  assert.deepEqual(r.keep[0].other_correct, ['vou ir']); assert.deepEqual(r.keep[0].accept, []);
  const mc = {...base, kind: 'mc', prompt: 'Amanhã eu ___ ao cinema.', options: ['vou', 'fui', 'ia', 'ir']};
  assert.equal(applyReview([mc], [{index: 0, ok: true, also_correct: [], correct_but_other: ['ia'], reason: ''}]).dropped.length, 1, 'mc with a second correct option is dropped');
});

test('word order: clickable tiles, truly shuffled, every natural order accepted, reset + drag + keyboard', () => {
  assert.deepEqual(sentenceTiles('Morgen ga ik naar Utrecht.', 'nl'), {words: ['morgen', 'ga', 'ik', 'naar', 'Utrecht'], end: '.'});
  assert.equal(sentenceTiles('Der Hund schläft.', 'de').words[0], 'Der', 'German nouns keep their capital');
  for (let seed = 1; seed < 40; seed++) {
    const t = shuffleTiles(['morgen', 'ga', 'ik', 'naar', 'Utrecht'], seed, ['Morgen ga ik naar Utrecht', 'Ik ga morgen naar Utrecht']);
    assert.ok(!['morgen ga ik naar utrecht', 'ik ga morgen naar utrecht'].includes(t.join(' ').toLowerCase()), 'never already correct: ' + t.join(' '));
  }
  const o = orderTiles('Morgen / ga / ik / naar / Utrecht', 'Morgen ga ik naar Utrecht.', ['Ik ga morgen naar Utrecht.'], 'nl', 'x');
  assert.ok(o.tiles.includes('morgen') && !o.tiles.includes('Morgen') && o.end === '.');
  assert.ok(sameWords(promptTiles('ga / ik / morgen').join(' '), 'Ik ga morgen.'));
  assert.equal(ambiguityIssue({kind: 'order', prompt: 'ga / ik / morgen', answer: 'Morgen ga ik.', accept: ['Ik ga morgen naar huis.']}, 'nl'), 'order words do not match the answer');
  // built-in tile items: alternatives use exactly the same words
  _resetGrammarCache();
  for (const l of ['nl', 'pt']) {
    const items = grammarBank(l).filter(g => g.kind === 'order'); assert.ok(items.length >= 5, l);
    for (const g of items) for (const a of [...g.answers, ...(g.other || [])]) assert.ok(sameWords(g.answers[0], a), g.key + ': ' + a);
  }
  const inv = grammarBank('nl').find(g => g.key === 'gr:nl:or:in:0');
  assert.deepEqual(inv.other, ['Ik ga morgen naar Utrecht.'], 'no inversion = correct, but not what is practised');
  // daily: an order question carries shuffled tiles; the AI bank's order kind too (no more retyping)
  const day = buildDaily({studentId: 's', day: '2026-12-03', level: 'B1', lang: 'nl', words: [], mistakes: [], homework: [], state: [], max: 40});
  const oq = day.questions.find(q => q.kind === 'order'); assert.ok(oq && oq.tiles.length >= 4 && !oq.prompt);
  const bq = toQuestion({id: 'b1', topic: 'Inversie', topic_key: 'inv', source: 'topic', payload: {kind: 'order', prompt: 'Vanavond / eten / we / pizza', instruction: 'Begin met de tijd', options: [], answer: 'Vanavond eten we pizza.', accept: [], other: ['We eten vanavond pizza.'], explanation: 'x', example: ''}}, 0, 'nl');
  assert.equal(bq.kind, 'order'); assert.ok(bq.tiles.includes('vanavond')); assert.deepEqual(bq.other, ['We eten vanavond pizza.']);
  const w = read('components/ExerciseBits.tsx');
  for (const x of [/draggable=/, /onDrop=/, /e\.key === 'ArrowLeft'/, /Opnieuw beginnen/, /role="group" aria-label=\{t\('Jouw zin'\)\}/, /set\(placed\.filter\(x => x !== w\)\)/]) assert.match(w, x);
  assert.match(read('components/DailyPractice.tsx'), /<WordTiles key=/); assert.match(read('components/Learning.tsx'), /it\.type==='order'&&tiles\[i\]\?<WordTiles/);
  assert.equal(templateFor('Inversie').type, 'order'); assert.equal(templateFor('Woordvolgorde in de hoofdzin').type, 'order');
  assert.equal(itemProblem({type: 'order', prompt: 'ik / ga / morgen / weg', options: [], answer: 'Morgen ga ik weg.', accept: ['Ik ga morgen weg.']}), '');
  assert.equal(itemProblem({type: 'order', prompt: 'ik / ga / morgen', options: [], answer: 'Morgen ga ik weg.'}), 'woorden passen niet bij het antwoord');
  assert.match(read('app/api/ai/exercises/route.ts'), /'reading', 'order'\]\)/);
});

test('conjugation: infinitive, meaning in the translation language, tense and person always shown', () => {
  assert.equal(verbMeaning('pt', 'pretender', 'nl'), 'van plan zijn');
  for (const ex of ['en', 'nl', 'pt', 'es', 'fr', 'de']) assert.ok(verbMeaning('nl', 'gaan', ex) || ex === 'nl', ex);
  assert.equal(verbMeaning('nl', 'gaan', 'nl'), '', 'no meaning that only repeats the verb');
  const tr = (l, k) => l === 'nl' ? k : (M[k] || [])[{en: 0, pt: 1, es: 2, fr: 3, de: 4}[l]] || k;
  assert.equal(tenseLabel('presente', 'nl', tr), 'tegenwoordige tijd (presente)');
  assert.equal(tenseLabel('presente', 'pt', tr), 'presente');
  assert.equal(tenseLabel('verleden tijd', 'en', tr), 'past tense (verleden tijd)');
  for (const k of ['tegenwoordige tijd', 'verleden tijd', 'voltooide tijd', 'verleden tijd (afgerond)', 'verleden tijd (gewoonte, beschrijving)']) assert.equal(M[k]?.length, 5, k);
  _resetGrammarCache();
  const day = buildDaily({studentId: 'c', day: '2026-12-03', level: 'A2', lang: 'pt', words: [], mistakes: [], homework: [], state: [], max: 40});
  const cj = day.questions.filter(q => q.conj); assert.ok(cj.length > 0);
  for (const q of cj) assert.ok(q.conj.verb && q.conj.tense && q.conj.person, q.ref);
  const set = conjugationSet('nl', 'A2', 8, 3); assert.ok(set.length && set.every(i => i.conj && i.conj.verb && i.conj.tense && i.conj.person));
  assert.match(read('components/ExerciseBits.tsx'), /verbMeaning\(lang, conj\.verb, ex\)/);
  assert.match(read('components/Learning.tsx'), /<ConjInfo conj=\{cj\} lang=\{ctx\.lang\} ex=\{ctx\.ex\} tr=\{tIn\}\/>/);
  const bq = toQuestion({id: 'c1', topic: 'Presente', topic_key: 'p', source: 'topic', payload: {kind: 'fill', prompt: 'Nós ____ viajar em julho.', instruction: 'Presente', options: [], answer: 'pretendemos', accept: [], explanation: 'x', example: '', cue: 'pretender', conj: {verb: 'pretender', meaning: 'van plan zijn', tense: 'tegenwoordige tijd', person: 'nós'}}}, 0, 'pt');
  assert.equal(bq.prompt, 'Nós ___ viajar em julho. (pretender)'); assert.equal(bq.conj.meaning, 'van plan zijn');
  assert.deepEqual(payloadOf({cue: ' pretender ', verb: {infinitive: 'pretender', meaning: 'van plan zijn', tense: 'presente', person: 'nós'}, other_correct: []}), {cue: 'pretender', conj: {verb: 'pretender', meaning: 'van plan zijn', tense: 'presente', person: 'nós'}});
});

test('natural sentences: no forced "Hoje em dia", present tense practised without a tense ambiguity; old bank retired', () => {
  _resetGrammarCache();
  const pt = grammarBank('pt');
  assert.ok(!pt.some(g => /Hoje em dia/.test(g.prompt)), 'no "Hoje em dia, nós fazemos o jantar"');
  assert.equal(pt.find(g => g.key === 'gr:pt:fi:fazer:pres:2').prompt, 'Nós _____ o jantar todos os dias.');
  const ch = pt.find(g => g.key === 'gr:pt:ch:ir:pres:0');
  assert.ok(ch.options.every(o => ['vou', 'vai', 'vamos', 'vão', 'ir'].includes(o)), 'present choice: only present forms + infinitive');
  const nl = grammarBank('nl');
  assert.ok(!nl.some(g => g.kind === 'fill' && g.hint && g.hint === `(${g.answers[0]})`), 'no cue that equals the answer (wij werken)');
  assert.ok(nl.some(g => g.prompt === 'Ik _____ vandaag thuis.'));
  assert.ok(NATURAL_RULES.some(r => /register/.test(r) && /frequency/.test(r) && /CEFR/.test(r)));
  const r = (read('app/api/daily/prepare/route.ts') + read('lib/dailyAi.ts'));
  assert.match(r, /\.\.\.NATURAL_RULES/); assert.match(r, /other_correct, never in accept/); assert.match(r, /invalidReason\(q, \{forbidden, lang: subject, ex: explain, level, topic/);
  assert.match(r, /qv: BANK_QV, \.\.\.payloadOf\(q(, subject)?\)/);
  assert.equal(BANK_QV, 4, 'questions without cue/verb info/ambiguity check are no longer served');
});

test('instructions and feedback follow the explanation language; exercise sentences stay in the target language', () => {
  const p = read('components/DailyPractice.tsx');
  assert.match(p, /const tx = \(k: string, \.\.\.a: unknown\[\]\) => tIn\(ex, k, \.\.\.a\)/);
  assert.match(p, /<p className="dp-sub">\{(spot \? tx\([^)]*\) : )?tx\(q\.sub\)\}<\/p>/);
  assert.match(p, /tx\('Goed!'\)/); assert.match(p, /tx\('Goed is:'\)/);
  assert.match(p, /toQuestion\(x, n, lang\)/);
  for (const k of ['(invulplek)', 'Jouw zin', 'Klik op de woorden in de goede volgorde', 'Beschikbare woorden', 'Alle woorden staan in je zin.', 'Begint met "{0}"', 'Ook correct! Hier oefenden we wel deze vorm:', 'Dat is correct — maar niet wat we hier oefenen.'])
    assert.equal(M[k]?.length, 5, k);
});
