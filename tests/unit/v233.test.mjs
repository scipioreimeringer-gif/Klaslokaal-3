// v233: no word in brackets that the sentence already has, no verb boxes for a pronoun, explanation in the chosen language
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tidyFill, aboutSelf, wrongLanguage} from '../../lib/tidyFill.ts';
import {toQuestion, invalidReason, bankIssue} from '../../lib/dailyAi.ts';
import {cleanItems} from '../../lib/homework/plan.ts';
import {BANK, toExercise, isFixed} from '../../lib/wordex/bank.ts';
import {MORE} from '../../lib/wordex/bankMore.ts';
import {GAPS} from '../../lib/wordex/bankGap.ts';
import {REST} from '../../lib/wordex/bankRest.ts';
import {PT_BANK} from '../../lib/wordex/bankPt.ts';
import {FIXED_LANGS} from '../../lib/wordex/langs.ts';
import {grammarBank} from '../../lib/grammar.ts';

const pay = x => ({kind: 'fill', instruction: '', options: [], accept: [], explanation: 'Dit is de regel.', example: '', qv: 4, ...x});
const PROVA = pay({prompt: 'Trouxe ___ prova para a aula.', cue: 'prova', instruction: 'Kies het juiste lidwoord voor een vrouwelijk woord', answer: 'a', explanation: "'Prova' is feminine, so we use 'a'. The article agrees with the noun."});
const VER = pay({prompt: 'Quero ___ ver hoje.', cue: 'ver', instruction: "Vervang 'mim' door de juiste vorm voor object van het werkwoord", answer: 'me', conj: {verb: 'ver', meaning: 'zien', tense: 'infinitivo', person: 'eu'}, explanation: "After a verb, use 'me', not 'mim'. 'Mim' cannot be the direct object here."});
const shown = (payload, topic = '', lang = 'pt') => tidyFill(toQuestion({id: 'x', topic, topic_key: null, source: 'error', payload}, 0, lang), lang);

test('the two questions of the owner', () => {
  assert.equal(shown(PROVA, 'Lidwoorden').prompt, 'Trouxe ___ prova para a aula. (bepaald lidwoord)');
  const v = shown(VER, 'Voornaamwoorden'); assert.equal(v.prompt, 'Quero ___ ver hoje.'); assert.equal(v.conj, undefined);
  for (const p of [PROVA, VER]) assert.ok(bankIssue(p, {lang: 'pt', ex: 'nl'}), 'not used again');
});
test('help that is real help stays', () => {
  const same = (prompt, answer, lang, conj) => { const q = {kind: 'fill', prompt, answers: [answer], conj}; assert.equal(tidyFill(q, lang), q, prompt); };
  same('Ele quer ir e eu ___ também. (ir)', 'vou', 'pt', {verb: 'ir', tense: 'presente', person: 'eu'});
  same('Ele ___ de fumar. (parar)', 'para', 'pt', {verb: 'parar', tense: 'presente', person: 'ele'});
  same('Ela mora ___ Brasil. (em + o)', 'no', 'pt'); same('Eu gosto dela e ela gosta de ___. (eu)', 'mim', 'pt');
  same('Ik ___ morgen. (werken)', 'werk', 'nl'); same('We moeten ___ haasten. (zich haasten)', 'ons', 'nl'); same('Er wacht ___ op je. (iemand)', 'een', 'nl');
});
test('other languages, plural and an article in the brackets', () => {
  const p = (prompt, answer, lang) => tidyFill({kind: 'fill', prompt, answers: [answer]}, lang).prompt;
  assert.equal(p('___ boeken liggen op tafel. (boek)', 'De', 'nl'), '___ boeken liggen op tafel.');
  assert.equal(p('Ik heb ___ tijd. (tijd)', 'geen', 'nl'), 'Ik heb ___ tijd.');
  assert.equal(p('Ich sehe ___ Hund. (der Hund)', 'den', 'de'), 'Ich sehe ___ Hund.');
  assert.equal(p('___ casa é azul. (casa)', 'Minha', 'pt'), '___ casa é azul.');
  assert.equal(p('Veo ___ (casa) casa.', 'la', 'es'), 'Veo ___ casa.');
});
test('the kind of article is named only when that is needed and gives nothing away', () => {
  const p = (prompt, answers, lang, hint = 'lidwoord') => tidyFill({kind: 'fill', prompt, answers, hint}, lang).prompt;
  assert.equal(p('Vi ___ filme.', ['um'], 'pt'), 'Vi ___ filme. (onbepaald lidwoord)');
  assert.equal(p('Vi ___ filme.', ['um', 'o'], 'pt'), 'Vi ___ filme.');
  assert.equal(p('Ik zie ___ boek.', ['een'], 'nl'), 'Ik zie ___ boek.');
  assert.equal(p('Vi ___ filme.', ['um'], 'pt', 'onbepaald lidwoord'), 'Vi ___ filme.');
  assert.equal(p('Vou ___ pé.', ['a'], 'pt', 'voorzetsel'), 'Vou ___ pé.');
});
test('homework gets the same', () => {
  const {kept} = cleanItems([{type: 'fill_in', prompt: 'Trouxe ___ prova (prova) para a aula.', options: [], answer: 'a'}], false, 'pt', 'Vul het lidwoord in');
  assert.equal(kept[0].prompt, 'Trouxe ___ prova para a aula.');
});
test('the speaker does not see, help or call themselves; reflexive verbs are fine', () => {
  for (const [s, l] of [['Quero me ver hoje.', 'pt'], ['Ik wil me morgen zien.', 'nl'], ['I want to see me.', 'en'], ['Quiero me ver.', 'es'], ['Je veux me voir.', 'fr'], ['Ich will mich sehen.', 'de']]) assert.ok(aboutSelf(s, l), s);
  for (const [s, l] of [['Você quer me ver hoje?', 'pt'], ['Quero me sentar.', 'pt'], ['Quero me encontrar com você.', 'pt'], ['Quero te ver hoje.', 'pt'], ['Ik wil me wassen.', 'nl'], ['Ich will mich setzen.', 'de']]) assert.ok(!aboutSelf(s, l), s);
});
test('an explanation in another language than chosen is refused, quoted examples do not count', () => {
  assert.equal(wrongLanguage(PROVA.explanation, 'nl'), 'en'); assert.equal(wrongLanguage(VER.explanation, 'nl'), 'en');
  assert.equal(wrongLanguage(VER.explanation, 'en'), '');
  for (const [s, l] of [["Na een werkwoord gebruik je 'me', niet 'mim'.", 'nl'], ["Use 'a gente' with the verb in the singular.", 'en'], ["Depois do verbo usamos 'me'.", 'pt'], ['Prova is vrouwelijk: a prova.', 'nl'], ["Após 'que' usa-se o subjuntivo.", 'pt'], ['Après un verbe, on utilise «me».', 'fr'], ['Nach dem Verb steht „mich“.', 'de'], ["Después del verbo se usa 'me'.", 'es']]) assert.equal(wrongLanguage(s, l), '', s);
});
test('none of our own fixed sentences repeats a word in brackets or is about the speaker', () => {
  const all = [...BANK, ...MORE, ...GAPS, ...REST, ...PT_BANK, ...Object.values(FIXED_LANGS).flatMap(l => l.rows)]; let n = 0; const bad = [];
  for (const b of all) { const e = toExercise(b); if (e.form === 'order') continue; n++;
    const lang = b.nr > 11000 ? 'fr' : b.nr > 10000 ? 'de' : b.nr > 9000 ? 'es' : b.nr > 7000 ? 'en' : b.nr > 5000 ? 'pt' : 'nl';
    const prompt = e.sentence + (e.cue ? ` (${e.cue})` : ''), q = {kind: 'fill', prompt, answers: e.answers[0].slice(0, 1), options: e.options};
    if (tidyFill(q, lang) !== q || aboutSelf(e.sentence.replace('___', e.answers[0][0]), lang)) bad.push(b.nr + ' ' + prompt + ' → ' + e.answers[0]); }
  for (const lang of ['nl', 'pt', 'en', 'es', 'fr', 'de']) for (const g of grammarBank(lang)) if (g.kind === 'fill') { n++; const q = {kind: 'fill', prompt: g.prompt + ' ' + (g.hint || ''), answers: g.answers}; if (tidyFill(q, lang) !== q) bad.push(g.key + ' ' + q.prompt); }
  console.log(n + ' sentences'); assert.deepEqual(bad, []); assert.ok(n > 3000);
});
test('the practice screen uses it for every question', () => {
  assert.match(readFileSync(new URL('../../components/DailyPractice.tsx', import.meta.url), 'utf8'), /tidyFill\(inChosen\(qs\[i\], lang, ex, tIn\)/);
});
