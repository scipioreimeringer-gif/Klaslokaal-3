// v197: the daily exercises for Brazilian Portuguese, with fixed sentences. No network, no database.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {APPROVED_PT, expectedPt, pickWordsPt, PT_BANK, PT_TEXTS, PT_WORDS, ptExercise, ptWordExercise} from '../../lib/wordex/bankPt.ts';
import {agree, allForms, formsOf, gerund, participle} from '../../lib/wordex/ptverb.ts';
import {bankFor, isFixed, pickFixed} from '../../lib/wordex/bank.ts';
import {judge, nearText} from '../../lib/wordex/check.ts';
import {pickDaily} from '../../lib/wordex/daily.ts';
import {viewOf} from '../../lib/wordex/steps.ts';
import {HINTS, TOPICS} from '../../lib/wordex/topics.ts';
import {ownWords} from '../../lib/wordex/langs.ts';
import {topicOf, wordsIn} from '../../lib/wordex/mistakes.ts';
import {loadBank, termKey} from '../../lib/wordbank/index.ts';
import {M} from '../../lib/i18n/messages.ts';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), read = f => readFileSync(path.join(root, f), 'utf8');
const PT = TOPICS.filter(t => t.lang === 'pt'), at = s => PT_BANK.find(b => b.text.includes(s)), all = PT_BANK.map(b => b.nr);

test('verb forms: regular, irregular and with another spelling', () => {
  assert.deepEqual(formsOf('falar', 'pres'), ['falo', 'fala', 'falamos', 'falam']); assert.deepEqual(formsOf('chegar', 'perf'), ['cheguei', 'chegou', 'chegamos', 'chegaram']); assert.deepEqual(formsOf('brincar', 'subj'), ['brinque', 'brinque', 'brinquemos', 'brinquem']);
  assert.deepEqual(formsOf('esquecer', 'subj'), ['esqueça', 'esqueça', 'esqueçamos', 'esqueçam']); assert.deepEqual(formsOf('começar', 'perf')[0], 'comecei'); assert.deepEqual(formsOf('fazer', 'fsub'), ['fizer', 'fizer', 'fizermos', 'fizerem']); assert.deepEqual(formsOf('ver', 'fsub'), ['vir', 'vir', 'virmos', 'virem']);
  assert.deepEqual(formsOf('ter', 'isub'), ['tivesse', 'tivesse', 'tivéssemos', 'tivessem']); assert.deepEqual(formsOf('comer', 'isub')[2], 'comêssemos'); assert.deepEqual(formsOf('ser', 'isub')[2], 'fôssemos'); assert.deepEqual(formsOf('chegar', 'isub')[2], 'chegássemos'); assert.deepEqual(formsOf('sair', 'pinf'), ['sair', 'sair', 'sairmos', 'saírem']); assert.deepEqual(formsOf('sair', 'fsub'), ['sair', 'sair', 'sairmos', 'saírem']);
  assert.deepEqual(formsOf('dizer', 'cond'), ['diria', 'diria', 'diríamos', 'diriam']); assert.equal(gerund('vir'), 'vindo'); assert.equal(participle('sair'), 'saído'); assert.deepEqual(agree('pago'), ['pago', 'paga', 'pagos', 'pagas']);
});
test('twelve sentences per topic, the form of the rule, one clear answer', () => {
  assert.equal(PT_BANK.length, 804); assert.deepEqual(all, Array.from({length: 804}, (_, i) => i + 5001)); assert.equal(new Set(PT_BANK.map(b => b.text)).size, 804); assert.ok(PT_BANK.every(b => b.nl));
  for (const t of PT) { assert.equal(PT_BANK.filter(b => b.topic === t.code).length, 12, t.code); assert.ok(isFixed(t.code)); } assert.ok(PT_BANK.every(b => PT.some(t => t.code === b.topic)));
  for (const b of PT_BANK) { const e = ptExercise(b), a = e.answers[0][0], want = expectedPt(b); if (want) assert.ok(want.includes(a), `${b.text} ${want}`); assert.equal(judge([a], e), 'correct', b.text); assert.match(e.sentence, /[.?]$/); assert.equal(e.sentence.split('___').length, 2);
    assert.ok(e.sentence.length >= 5 && e.instruction.length <= 200 && e.variant === 'vast-' + b.nr); for (const h of e.hints) assert.ok(HINTS[h], h);
    if (e.options.length) { assert.equal(new Set(e.options).size, e.options.length); assert.ok(e.options.includes(a), b.text); for (const o of e.options.filter(x => x !== a)) assert.equal(judge([o], e), 'wrong', `${b.text} ${o}`); }
    else { assert.notEqual(a, e.cue, b.text); for (const f of e.forms.filter(x => x !== a)) assert.ok(['wrong', 'near'].includes(judge([f], e)), `${b.text} ${f}`); } }
  const first = PT_BANK.map(ptExercise).filter(e => e.options.length); assert.ok(first.filter(e => e.options[0] === e.answers[0][0]).length < first.length * 0.65, 'the right one is not always first');
});
test('another tense is a good sentence, a missing accent may be typed again, another person is wrong', () => {
  const e = s => ptExercise(at(s)); assert.equal(judge(['trabalhava'], e('{trabalhei}')), 'near'); assert.equal(nearText(['trabalhava'], e('{trabalhei}')).a[0], 'pretérito perfeito'); assert.equal(judge(['trabalhou'], e('{trabalhei}')), 'wrong');
  assert.equal(judge(['fala'], e('{fale}')), 'near'); assert.match(nearText(['fala'], e('{fale}')).k, /você/); assert.equal(judge(['saido'], e('{saído}')), 'typo'); assert.equal(judge(['pãos'], e('{pães}')), 'wrong'); assert.equal(judge(['faco'], e('{faço}')), 'typo');
});
test('hidden until the owner approves; never above the level; the Dutch learner gets no Portuguese', () => {
  for (const t of PT) assert.equal(t.ready, PT_BANK.filter(b => b.topic === t.code).every(b => APPROVED_PT.includes(b.nr)), t.code);
  if (!APPROVED_PT.length) assert.equal(bankFor('pt-present', 'B1').length, 0); assert.ok(bankFor('pt-crase', 'B1', all).every(b => b.level === 'B2') && bankFor('pt-crase', 'B2', all).length === 12); assert.ok(bankFor('pt-present', 'A1', all).every(b => b.level === 'A1'));
  const sql = read('supabase/v197.sql') + read('supabase/v206.sql'); for (const t of PT) assert.ok(sql.includes(`('${t.code}', 'pt', '${t.title}'`), t.code);
  const items = pickFixed(['pt-present', 'pt-serestar'], 'A1', 12, [], [], all).map((e, i) => ({...e, id: 'z' + i})), day = pickDaily({items, combos: [], topics: ['pt-present', 'pt-serestar'], count: 5, day: '2026-12-28'}); assert.equal(day.length, 5); assert.equal(new Set(day.map(x => x.variant)).size, 5);
});
test('own words: a sentence from the list, with the meaning of the learner, and again when it is due', async () => {
  const bank = new Map((await loadBank('pt')).map(w => [termKey(w.term), w])), nrs = PT_WORDS.map(w => w.nr); assert.equal(PT_WORDS.length, 100); assert.equal(new Set(PT_WORDS.map(w => w.word)).size, 100); for (const w of PT_WORDS) assert.equal(bank.get(w.word)?.level, w.level, w.word);
  const own = [{id: 'c', term: 'a cama', translation: 'het bed'}, {id: 'x', term: 'a palavra', translation: 'het woord'}, {id: 'm', term: 'a mesa', translation: 'de tafel', status: 'mastered'}, {id: 'k', term: 'comer', translation: 'eten'}], ids = (old, due) => pickWordsPt(own, 5, old, due, nrs).map(e => e.vocab_id);
  assert.deepEqual(ids([], []), ['c', 'k']); assert.deepEqual(ids([{vocab_id: 'c', topic: null, used_on: null}], ['c']), ['k'], 'still in stock'); assert.deepEqual(ids([{vocab_id: 'c', topic: null, used_on: '2026-12-01'}], []), ['k'], 'not due'); assert.deepEqual(ids([{vocab_id: 'c', topic: null, used_on: '2026-12-01'}], ['c']), ['c', 'k'], 'due words first');
  const e = ptWordExercise(PT_WORDS[0], own[0]), v = viewOf(e, 0); assert.deepEqual([v.cue, v.letter], ['het bed', 'c']); assert.equal(viewOf(e, 3).cue, 'het bed') /* v253: casa fits too */; assert.equal(judge(['cama'], {...e, letter: v.letter}), 'correct'); assert.equal(viewOf(ptWordExercise(PT_WORDS[2], own[2]), 3).letter, 'm');
  const route = read('app/api/word-exercises/route.ts'); assert.ok(ownWords('pt') && !ownWords('nl') && route.indexOf('if (pickOwn) {') > 0 && route.indexOf('if (pickOwn) {') < route.indexOf("await enforceLimit(db, user.id, 'exercises', student.id);\n    const log"), 'Portuguese never reaches the AI');
});
test('lesson mistakes: every mistake finds its topic', () => {
  for (const [o, c, k, cat, topic] of [['eu sou cansado', 'eu estou cansado', 'ser_estar', 'Ser e estar', 'pt-serestar'], ['a problema', 'o problema', 'articles', 'Artigos', 'pt-article'], ['moro em o Rio', 'moro no Rio', 'prepositions', 'Preposições', 'pt-contraction'], ['gosto chocolate', 'gosto de chocolate', 'prepositions', 'Preposições', 'pt-verbprep'],
    ['obrigado para a ajuda', 'obrigado pela ajuda', 'prepositions', 'Preposições', 'pt-porpara'], ['eu fazi', 'eu fiz', 'past_tense', 'Pretérito perfeito', 'pt-perfect'], ['eu morei lá', 'eu morava lá', 'past_tense', 'Pretérito imperfeito', 'pt-imperfect'], ['ontem ia', 'ontem fui', 'past_tense', 'Perfeito e imperfeito', 'pt-pastchoice'],
    ['quando eu tenho', 'quando eu tiver', 'subjunctive', 'Futuro do subjuntivo', 'pt-futuresubj'], ['espero que vem', 'espero que venha', 'subjunctive', 'Subjuntivo', 'pt-subjunctive'], ['pao', 'pão', 'pronunciation', 'Pronúncia', null]]) assert.equal(topicOf({original: o, corrected: c, category_key: k, category: cat}, 'pt'), topic, o);
  assert.deepEqual(wordsIn({original: 'eu trabalha', corrected: 'eu trabalho'}, 'pt-present', [{id: 't', term: 'trabalhar', translation: 'werken'}, {id: 'c', term: 'a casa', translation: 'huis'}]), ['t']); assert.ok(allForms('trabalhar').includes('trabalho'));
});
test('every explanation, hint and title has its translations', () => { for (const k of [...PT_TEXTS(), ...PT.map(t => t.title), ...PT_BANK.flatMap(b => ptExercise(b).hints.map(h => HINTS[h]))]) assert.equal(M[k]?.length, 5, k); });
test('the card of the teacher is there for every language with exercises, not only for Dutch', () => {
  for (const f of ['StudentData', 'WordExercises', 'WordDaily', 'TopicAdvice']) assert.doesNotMatch(readFileSync(new URL(`../../components/${f}.tsx`, import.meta.url), 'utf8'), /lang ?(===|!==) ?'nl'/, f);
  assert.match(readFileSync(new URL('../../components/StudentData.tsx', import.meta.url), 'utf8'), /<WordExercises studentId=\{studentId\} lang=\{lang\} earlier=/);
});
