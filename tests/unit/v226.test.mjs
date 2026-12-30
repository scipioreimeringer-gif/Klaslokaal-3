// v226: no sentences and no pieces of sentences on flashcards; real expressions stay. Made-up examples, no AI, no database.
import test from 'node:test'; import assert from 'node:assert/strict';
import {fitsGame, isFixed, needsReview, practisable, vocabUnit} from '../../lib/vocab/unit.ts';
import {KNOWN} from '../../lib/vocab/expressions.ts';
import {detectPages} from '../../lib/vocab/detect.ts';
import {loadBank} from '../../lib/wordbank/index.ts';
import {FIXED_LANGS} from '../../lib/wordex/langs.ts';
const STAY = {
  nl: 'rekening houden met|zin hebben in|af en toe|van harte|op tijd|iemand voor de gek houden|de Olympische Spelen|kant en klaar|trots zijn op|hoe laat|elke dag', pt: 'dar um jeito|o fim de semana|fogos de artifício|pista de skate|de repente|em breve|à noite|são e salvo|não aguentar mais|o Rio de Janeiro|Quanto custa?|algo assim',
  en: 'take into account|a cup of tea|the traffic light|on time|in advance|black and white|to be hungry|get rid of|how are you?', es: 'tener en cuenta|fin de semana|dolor de cabeza|sin embargo|sano y salvo|darse cuenta de|¿Qué tal?', fr: "pomme de terre|avoir besoin de|en retard|sain et sauf|brosse à dents|d'accord|s'il vous plaît|se rendre compte de", de: 'Bescheid sagen|in Ruhe lassen|hin und her|zum Beispiel|zu Hause|Angst haben vor|den Müll rausbringen|die Nase voll haben',
};
const GO = {
  nl: 'in welke provincies|naar de markt|hoeveel mensen|omdat het regent|de trein vertrekt morgen|met mijn zus|in Amsterdam|10 kilo', pt: 'em quais estados|depois do almoço|quantas pessoas|se não for|no Airbnb|na praia|o menino comeu o bolo|com a minha mãe|100 quilos|Maria mora aqui', en: 'in which states|with my sister|if it rains|the dog is big|next to the bank|where you live|many people|to the market',
  es: 'en qué estados|cuántas personas|con mi hermana|el perro es grande|a la playa|después de la clase|la niña come pan', fr: "dans quels pays|quelle couleur|avec ma sœur|le chien est grand|j'ai faim|où tu habites|nous allons au marché", de: 'in welchen Ländern|wie viele Leute|mit meiner Schwester|der Hund ist groß|wo du wohnst|der Zug fährt morgen',
};
test('six languages: words and expressions stay, pieces of sentences wait for the teacher', () => {
  for (const l in STAY) for (const t of STAY[l].split('|')) assert.notEqual(vocabUnit(t, {lang: l}), 'phrase', l + ' ' + t);
  for (const l in GO) for (const t of GO[l].split('|')) assert.equal(vocabUnit(t, {lang: l}), 'phrase', l + ' ' + t);
});
test('"which" and "how many" are a question whatever the label; other labelled expressions stay', () => {
  for (const [t, l] of [['em quais estados', 'pt'], ['welke kleur', 'nl'], ['quelle couleur', 'fr'], ['se não for', 'pt'], ['no Airbnb', 'pt']]) assert.equal(vocabUnit(t, {lang: l, pos: 'expression'}), 'phrase', t);
  assert.equal(vocabUnit('com unhas e dentes', {lang: 'pt'}), 'phrase'); assert.equal(vocabUnit('com unhas e dentes', {lang: 'pt', pos: 'uitdr.'}), 'expression');
});
test('sentences of our own exercises: at least 95 of 100 are recognised, also without the full stop', () => {
  for (const l in FIXED_LANGS) { const r = FIXED_LANGS[l].rows.map(x => x.text.replace(/[{}]/g, '').replace(/[.?!]+$/, '')).filter(t => /\s/.test(t)), n = r.filter(t => vocabUnit(t, {lang: l}) === 'phrase').length; assert.ok(n / r.length > 0.95, `${l} ${n}/${r.length}`); }
});
test('nothing of the built-in word list is lost, and every listed expression is written the way it is compared', async () => {
  for (const l of ['nl', 'pt']) for (const b of (await loadBank(l)).filter(b => !['ik weet het niet', 'ik heb haast', 'geen zin hebben', 'estou com fome', 'estou com sede'].includes(b.term) /* sentences with a person or a loose "geen", v113 */)) assert.equal(needsReview({term: b.term, lang: l, source: 'level', pos: /^(expression|saying|proverb)$/.test(b.cat) ? 'expression' : null}), false, b.term);
  for (const l in KNOWN) for (const t of KNOWN[l]) assert.ok(isFixed(t, l) && t === t.toLowerCase(), l + ' ' + t);
});
test('stored rows: kept, out of the exercises; typed by the teacher or learner stays', () => {
  const rows = [{term: 'em quais estados', source: 'canvas'}, {term: 'em quais estados', source: 'teacher'}, {term: 'em quais estados', source: 'student'}, {term: 'o estado', source: 'canvas'}].map(r => ({...r, lang: 'pt'}));
  assert.deepEqual(practisable(rows, 'pt').map(r => r.source + r.term.length), ['teacher16', 'student16', 'canvas8']); assert.equal(rows.length, 4);
  assert.ok(!fitsGame({term: 'em quais estados', lang: 'pt'}));
});
test('canvas: a piece of a sentence with its translation goes to the teacher, without an AI call', async () => {
  let calls = 0; const html = '<div data-t="li">em quais estados = in which states</div><div data-t="li">o estado = the state</div>';
  const r = await detectPages([{title: 'p', html}], {existing: [], scanned: new Set(), targetName: 'Portuguese', explainName: 'English', level: 'A1', targetCode: 'pt', ask: async () => { calls++; return {items: []}; }});
  assert.equal(calls, 0); assert.deepEqual(r.suggestions.map(x => x.term), ['o estado']); assert.deepEqual(r.review.map(x => x.term), ['em quais estados']);
});
