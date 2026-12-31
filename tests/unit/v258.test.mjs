// v258 (owner, 31 December 2026): the words in brackets and the explanation are in the language of "Uitleg in", for every lesson language.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadMessages, tIn} from '../../lib/i18n.ts';
import {cueIn, inChosen, labelIn, ruleIn, whyIn} from '../../lib/ownText.ts';
import {languageOf, tidyFill, wrongLanguage} from '../../lib/tidyFill.ts';
import {genSystem, invalidReason, reviewSystem, toQuestion} from '../../lib/dailyAi.ts';
import {inOwnLanguage} from '../../lib/wordex/meanings.ts';
import {correctionSet} from '../../lib/practice.ts';
import {TOPICS} from '../../lib/wordex/topics.ts';

await loadMessages();
const LANGS = ['nl', 'en', 'pt', 'es', 'fr', 'de'];
// the question of the screenshot
const US = {kind: 'fill', prompt: 'Vocês podem ___ ajudar agora?', cue: 'us', instruction: 'Gebruik het juiste persoonlijk voornaamwoord vóór de infinitief', options: [], answer: 'nos', accept: [], explanation: "O pronome objeto vem antes do infinitivo: 'nos ajudar'.", example: 'Eles vão nos esperar.', qv: 4};
const show = (payload, lang, ex, row = {}) => tidyFill(inChosen(toQuestion({id: 'x', topic: 'Voornaamwoorden', topic_key: 'pronouns', source: 'error', payload, ...row}, 0, lang), lang, ex, tIn), lang, k => tIn(ex, k));

test('v258: the question of the screenshot, in every language', () => {
  const nl = show(US, 'pt', 'nl');
  assert.equal(nl.prompt, 'Vocês podem ___ ajudar agora? (ons)'); assert.match(nl.explain, /^Bij een werkwoord: .* → Eles vão nos esperar\.$/); assert.equal(nl.hint, US.instruction); assert.deepEqual(nl.answers, ['nos']);
  for (const [ex, cue] of [['en', 'us'], ['fr', 'nous'], ['de', 'uns'], ['es', 'nosotros' /* "nos" is the answer */]]) {
    const q = show(US, 'pt', ex, {explain_lang: 'nl'});
    assert.ok(q.prompt.endsWith(`(${cue})`), q.prompt); assert.equal(wrongLanguage(q.explain.split('→')[0], ex), '', q.explain); assert.notEqual(q.hint, US.instruction);
  }
  assert.ok(show(US, 'pt', 'pt').prompt.endsWith('(us)'), 'in Portuguese the translation would be the answer');
});

test('v258: small words and words of the lists; a base form stays', () => {
  const c = (cue, answer, lang, ex, verb) => cueIn(cue, [answer], lang, ex, verb);
  assert.equal(c('with', 'com', 'pt', 'nl'), 'met'); assert.equal(c('her', 'haar', 'nl', 'fr'), 'la'); assert.equal(c('him', 'ihn', 'de', 'nl'), 'hem'); assert.equal(c('because', 'parce que', 'fr', 'nl'), 'omdat'); assert.equal(c('ons', 'us', 'en', 'de'), 'uns');
  assert.equal(c('ons', 'nos', 'pt', 'nl'), ''); assert.equal(c('eu', 'me', 'pt', 'nl'), '', 'not known: stays'); assert.equal(c('de + o', 'do', 'pt', 'nl'), '');
  assert.equal(c('ajudar', 'ajudo', 'pt', 'nl', 'ajudar'), '', 'the infinitive is Portuguese on purpose');
  assert.equal(c('table', 'mesa', 'pt', 'nl'), 'tafel'); assert.equal(c('table', 'mesa', 'es', 'nl'), 'tafel'); assert.equal(c('house', 'maison', 'fr', 'de'), 'Haus');
  assert.equal(c('xyz', 'mesa', 'pt', 'nl'), '');
});

test('v258: the wrong language is seen, also in a short sentence', () => {
  for (const ex of ['nl', 'en', 'es', 'fr', 'de']) assert.ok(wrongLanguage(US.explanation, ex), ex);
  assert.equal(wrongLanguage(US.explanation, 'pt'), '');
  assert.equal(wrongLanguage("Na 'querer que' komt een subjuntivo.", 'nl'), ''); assert.equal(wrongLanguage('El pronombre va antes del infinitivo.', 'es'), '');
  assert.equal(languageOf('O verbo vem no fim.'), 'pt'); assert.equal(languageOf('nos ajudar'), '');
  const q = {...US, target: 'E1', verb: {infinitive: '', meaning: '', tense: '', person: ''}, other_correct: [], option_tr: [], gloss: []};
  assert.equal(invalidReason(q, {lang: 'pt', ex: 'nl'}), 'explanation in another language');
  assert.equal(invalidReason({...q, explanation: 'Het voornaamwoord staat vóór de infinitief.'}, {lang: 'pt', ex: 'nl'}), null);
});

test('v258: the rules are there in the chosen language', () => {
  const all = {};
  for (const t of TOPICS.filter(t => t.ready)) for (const ex of LANGS) { const r = ruleIn(t.code, ex, tIn); assert.doesNotMatch(r, /\{\d\}/, t.code); (all[t.lang] ||= []).push(!!r); if (r && ex !== 'nl') assert.notEqual(r, ruleIn(t.code, 'nl', tIn), t.code + ' ' + ex); }
  for (const l of ['pt', 'en', 'es', 'fr', 'de']) assert.ok(all[l].filter(Boolean).length / all[l].length > 0.95, l);
  assert.match(ruleIn('nl-negation', 'en', tIn, ['geen']), /geen/i); assert.equal(ruleIn('nl-negation', 'en', tIn, ['x']), '', 'two rules: not guessed'); assert.equal(ruleIn(null, 'nl', tIn), '');
  assert.equal(labelIn('Voornaamwoorden', 'pt', 'en', tIn), 'Pronouns');
});

test('v258: a question made in another language: what is asked, meanings and options too', () => {
  const p = {kind: 'mc', prompt: 'Ela mora ___ mim.', instruction: 'Kies het juiste voorzetsel', options: ['com', 'sem', 'para', 'entre'], answer: 'com', accept: [], explanation: 'Je zegt: com = met.', example: '', qv: 4, gloss: [{term: 'mora', tr: 'woont'}], otr: {com: 'met', sem: 'zonder', para: 'voor', entre: 'tussen'}};
  const q = show(p, 'pt', 'en', {topic: 'Voorzetsels', topic_key: 'prepositions', explain_lang: 'nl'});
  assert.equal(q.gloss, undefined); assert.ok(!q.otr || q.otr.com === 'with'); assert.equal(q.answers[0], 'com'); assert.equal(q.options.length, 4); assert.equal(wrongLanguage(q.hint || '', 'en'), '');
  const same = show(p, 'pt', 'nl', {topic: 'Voorzetsels', topic_key: 'prepositions', explain_lang: 'nl'}); assert.deepEqual([same.gloss, same.otr, same.hint], [p.gloss, p.otr, p.instruction]);
});

test('v258: the tense stands in the box above the sentence, in the chosen language', () => {
  const p = {kind: 'fill', prompt: 'Ontem eu ___ no parque.', cue: 'correr', instruction: 'Gebruik de verleden tijd', options: [], answer: 'corri', accept: [], explanation: 'De uitgang van eu is hier -i.', example: '', qv: 4, conj: {verb: 'correr', meaning: 'rennen', tense: 'pretérito perfeito', person: 'eu'}};
  for (const ex of ['en', 'pt', 'es']) { const q = show(p, 'pt', ex, {topic: 'x', topic_key: 'ptbr-a2-01', explain_lang: 'nl'}); assert.equal(q.conj.tense, 'pretérito perfeito'); assert.notEqual(q.conj.meaning, 'rennen'); assert.equal(q.hint, undefined); assert.ok(q.prompt.endsWith('(correr)')); }
});

test('v258: the reason with a mistake from the lesson (written in the language of the lesson)', () => {
  const why = 'O pronome vem antes do verbo.';
  assert.equal(whyIn(why, 'pt', 'pt', tIn, 'pt-object'), why); assert.match(whyIn(why, 'pt', 'nl', tIn, 'pt-object'), /^Bij een werkwoord/); assert.equal(whyIn(why, 'pt', 'nl', tIn, null), '');
  assert.equal(whyIn('Het voornaamwoord staat voor het werkwoord.', 'pt', 'nl', tIn), 'Het voornaamwoord staat voor het werkwoord.');
  const [it] = correctionSet([{key: 'err:1', original: 'Ele viu eu ontem', corrected: 'Ele me viu ontem', why, topic: 'pt-object'}], 'pt', 'A2', 1, 1); assert.deepEqual(it.notes, [{k: why, own: ['pt', 'pt-object']}]);
  const q = inChosen({kind: 'correct', source: 'mistake', ref: 'err:1', label: 'Voornaamwoorden', prompt: 'Ele viu eu ontem', explain: 'Ele me viu ontem — ' + why, answers: ['Ele me viu ontem']}, 'pt', 'nl', tIn);
  assert.ok(q.explain.startsWith('Ele me viu ontem') && !q.explain.includes(why), q.explain);
});

test('v258: an own word in the daily exercises has its stored translation in the chosen language', () => {
  const e = {topic: null, form: 'word', variant: 'los-1', term: 'de afspraak', sentence: 'In het Nederlands: ___', cue: 'appointment', answers: [['afspraak']], notes: [{k: '{0} = {1}', a: ['de afspraak', 'appointment']}], extra: {meaning: 'appointment', tr: {tr_fr: 'le rendez-vous', tr_de: 'afspraak'}}};
  const fr = inOwnLanguage(e, 'nl', 'fr'); assert.equal(fr.cue, 'le rendez-vous'); assert.equal(fr.notes[0].a[1], 'le rendez-vous');
  assert.equal(inOwnLanguage(e, 'nl', 'de').cue, 'appointment', 'never the answer itself'); assert.equal(inOwnLanguage(e, 'nl', 'es').cue, 'appointment', 'not stored for Spanish');
});

test('v258: the AI is told so, in the same requests as before', () => {
  const s = genSystem({target: 'Brazilian Portuguese', level: 'A2', guide: '', words: [], ex: 'Dutch', tl: 'Dutch'}); assert.match(s, /cue that is a translation is in Dutch, NEVER in English/); assert.match(reviewSystem('Portuguese', 'A2', 'Dutch'), /cue is a translation in another language than Dutch/);
  const r = readFileSync(new URL('../../app/api/daily/prepare/route.ts', import.meta.url), 'utf8'); assert.equal((r.match(/await ask(Fast|Strong)\(/g) || []).length, 2);
});
