// v155: which exercise is made with which word. The CODE chooses the word, the grammar and the exact form (from the forms
// stored with the approved word); the AI only writes a sentence around it. Pure and unit-tested, no AI, no database.
import type {Grammar} from '../vocab/detect.ts';
import {posOf} from '../vocab/forms.ts';
import {putRight} from '../vocab/nlverb.ts';
import type {Note} from '../grammar.ts';
import type {TopicCode} from './topics.ts';
import {EVERYDAY, EVERYDAY_VERBS, isEveryday} from './everyday.ts';
import {isLong, isRole, needText, verbTip} from './verbs.ts';

export type Word = {id: string; term: string; translation: string; pos?: string | null; grammar?: Grammar | null; /** v160: 'mastered' = three times right: no more exercises */ status?: string | null};
export type Tense = 'present' | 'past';
/** One stored form of the word and what it means: used to see why another answer fits, and to tell a typo from another form. */
export type Fact = {f: string; tense?: Tense; n?: 'sg' | 'pl'};
/** conjugate = verb form · inflect = form of a noun or adjective · word = missing word from the list · choice = de/het, niet/geen
 *  · order = finish the sentence with the given words, first word fixed (v160) · expression = missing word of an expression (v160) */
export type Form = 'conjugate' | 'inflect' | 'word' | 'choice' | 'order' | 'expression';
/** v160: the parts of a word-order exercise that the code fixes: the finite verb (belt … op · opbelt) and where it stands. */
export type Order = {kind: 'inv' | 'sub'; verb: string; part: string; inf: string};
/** v165: the tense that is asked; it always stands in the hint, a time word such as vanavond does not decide it. */
export type AskedTense = 'verleden tijd' | 'tegenwoordige tijd' | 'voltooide tijd';
export type Plan = {wordId: string; term: string; meaning: string; topic: TopicCode | null; form: Form; variant: string; target: string[]; /** other spellings that are always right (jij kunt / kan) */ also: string[][];
  cue: string; instruction: string; options?: string[]; /** instruction for the writer */ say: string; /** words that must be in the sentence */ must: string[]; person?: 0 | 1 | 2 | 3; fact?: Fact; forms: Fact[]; notes: Note[]; aux?: 'H' | 'Z'; reflexive?: boolean; order?: Order;
  /** v165 */ tense?: AskedTense; /** extra hints that always belong to it (meervoud) */ hint?: string[]; verb?: Verb; /** the learner sees the meaning of the word, not the word */ senses?: string[]; who?: string; when?: string;
  /** v167: the verbs the sentence can be made with, when it is not the word itself (gaan, komen …) */ known?: string[]; /** other words of the same list the writer may take instead */ others?: {id: string; term: string; word: string; meaning: string; senses: string[]}[]; use?: Grammar['use']; /** "vorig jaar" is normal with this verb */ long?: boolean};

const clean = (s: unknown) => String(s || '').replace(/\s+/g, ' ').trim();
const REFL = ['me', 'je', 'zich', 'ons', 'je', 'zich'];
export type Verb = {inf: string; part: string; reflexive: boolean; prep: string; aux: string; present: (string[] | null)[]; pastSg: string[] | null; pastPl: string[] | null; participle: string};
/** The stored verb forms, taken apart: "belde op" → ["belde", "op"]. A form that does not fit the infinitive is not used. */
export function verbOf(w: Word): Verb | null {
  if (!w.grammar || posOf(w.grammar, w.pos) !== 'verb') return null;
  const g = putRight(w.grammar, w.grammar.base || w.term);   // v192: also for words that were stored before
  const reflexive = g.reflexive === 'yes' || /^zich\s/i.test(w.term), prep = clean(g.prep).toLowerCase();
  const strip = (s: unknown) => { let x = clean(s); if (prep) x = x.replace(new RegExp('\\s' + prep + '$', 'i'), ''); if (reflexive) x = x.replace(/^zich\s+/i, '').replace(/\s(me|mij|je|zich|ons|jullie)(?=\s|$)/i, ''); return x.trim(); };
  const inf = strip(g.base || w.term).toLowerCase(); if (!/^\p{L}+$/u.test(inf) || !/n$/.test(inf)) return null;
  const sep = g.separable === 'yes', part = sep ? [strip(g.conj_present?.[2]), strip(g.present), strip(g.past_sg)].map(x => x.split(' ')[1] || '').find(p => p && inf.startsWith(p.toLowerCase()) && inf.length > p.length + 2) || '' : '';
  if (sep && !part) return null;
  const form = (s: unknown) => { const t = strip(s).split(' '); return !t[0] || !t.every(x => /^[\p{L}’'-]+$/u.test(x)) ? null : sep ? (t.length === 2 && t[1] === part ? t : null) : t.length === 1 ? t : null; };
  const pp = strip(g.participle);
  return {inf, part, reflexive, prep, aux: g.aux || '', present: [0, 1, 2, 3].map(i => form(g.conj_present?.[i] || (i === 2 ? g.present : ''))), pastSg: form(g.past_sg), pastPl: form(g.past_pl), participle: /^[\p{L}’'-]+$/u.test(pp) ? pp : ''};
}
const MODAL: Record<string, [string, string, string, string, string, string]> = {kunnen: ['kan', 'kunt', 'kan', 'kunnen', 'kon', 'konden'], moeten: ['moet', 'moet', 'moet', 'moeten', 'moest', 'moesten'], willen: ['wil', 'wilt', 'wil', 'willen', 'wilde', 'wilden'], mogen: ['mag', 'mag', 'mag', 'mogen', 'mocht', 'mochten']};
export const ZIJN: Record<string, string> = {gaan: 'gegaan', komen: 'gekomen', blijven: 'gebleven', vertrekken: 'vertrokken', worden: 'geworden'};
const AUX: Record<'H' | 'Z', string[]> = {H: ['heb', 'hebt', 'heeft', 'hebben'], Z: ['ben', 'bent', 'is', 'zijn']};
const WHO = ['"ik"', '"jij" (written before the verb, never after it), in something people really say to somebody, such as dividing tasks after one short sentence ("Ik kook vanavond. Jij doet de boodschappen."), never telling them what they do themselves', 'one person or thing: "hij", "zij" or a singular noun such as "mijn zus"', 'several people or things: "we", "zij" or a plural noun such as "mijn ouders"'];
const WHO_NL = ['ik', 'jij', 'hij / zij', 'wij / zij'];
const n = (i: number): 'sg' | 'pl' => (i === 3 ? 'pl' : 'sg');
const VERB = 'Vul de goede vorm in. Gebruik alleen het werkwoord tussen haakjes.', WORD = 'Vul de goede vorm van het woord in.';
const ORDER = 'Maak de zin af. Gebruik alleen deze woorden.';
const LEAD = 'The rest of the sentence, or one short sentence before it, leads to this word, so that somebody who does not see it can guess it (example: "Ik heb kiespijn. Morgen ga ik naar de {tandarts}."). No other form of the word and no word made from it.';
const br = (t: string[]) => t.map(x => `{${x}}`).join(' … ');

/** v165: the separate meanings of a translation, without an article: "the turtle; the tortoise" → turtle, tortoise. */
export const senses = (translation: string) => [...new Set(clean(translation).replace(/\([^)]*\)/g, ' ').split(/\s*[;,/]\s*|\s+or\s+/).map(x => clean(x).replace(/^(the|an?|o|os|as|um|uma|el|la|los|las|un|una|le|les|une|der|die|das|den|ein|eine)\s+(?=\S)/i, '').replace(/^l['’]/i, '')).filter(Boolean))].slice(0, 6);
export function verbFacts(v: Verb): Fact[] {
  const out: Fact[] = [], add = (t: string[] | null, tense: Tense, k: 'sg' | 'pl') => { if (t) out.push({f: t.join(' '), tense, n: k}); };
  v.present.forEach((t, i) => add(t, 'present', n(i))); add(v.pastSg, 'past', 'sg'); add(v.pastPl, 'past', 'pl');
  return [...out, {f: v.inf}, ...(v.participle ? [{f: v.participle}] : [])];
}
const WHO_ORDER = ['"ik"', '"jij"', '"hij" or a singular noun such as "mijn zus", never "zij"', '"we" or a plural noun such as "mijn ouders", never "zij"'];
export const CONJ = ['omdat', 'als', 'dat', 'terwijl'];
/** v192: the code hands out the conjunction: left alone the writer always took omdat, with a reason that is none (small proof: 14 of 15 refused). */
const CONJ_FOR: Record<0 | 2 | 3, 'als' | 'dat'> = {0: 'als', 2: 'dat', 3: 'dat'};
const CONJ_SAY = {als: ': the condition or the moment for an ordinary plan or habit ("Ik bel je als ik de trein neem")', dat: ': what somebody hears, hopes, thinks, knows or says ("Ik hoor dat de buren hun huis verkopen", "We hopen dat mijn broer die baan krijgt"). It is news or an opinion that people really tell'};
const KNOWN_CONJ: Record<0 | 2 | 3, [string, string]> = {0: ['omdat', 'an ordinary reason: "Ik kom later, omdat ik op de bus wacht"'], 2: ['dat', 'what somebody hears, hopes, thinks or knows: "Ik denk dat mijn broer in de tuin werkt"'], 3: ['als', 'the condition or the moment: "Het is altijd gezellig als mijn ouders bij ons eten"']};
const OR_BECAUSE = ' Take "omdat" instead when this verb is the ordinary reason for something ("Ik neem de bus, omdat de treinen staken")';
const OPEN = new Set(["iemand", "iets", "zich", "je", "m'n", "z'n", "zijn", "jouw", "mijn"]), SMALL = new Set('de het een in op aan van met voor naar uit bij te om over onder door tot als is niet geen er en of maar dat dit wat hoe'.split(' '));
/** Words that people hardly use in the plural ("alle wateren"): no plural exercise. */
const MASS = new Set('water melk koffie thee bier wijn suiker zout peper boter kaas vlees geld goud zilver regen sneeuw ijs weer lucht zand hout papier plastic rijst pindakaas muziek hulp honger dorst geluk verkeer nieuws informatie onderwijs personeel politie fruit speelgoed afval'.split(' '));
/** The word to leave out of an expression (not the verb, not a small word), and the words that must stay. */
export function expressionGap(term: string): {gap: string; rest: string[]; verb: boolean; open: boolean} | null {
  const w = clean(term).replace(/[.!?]+$/, '').split(' '); if (w.length < 2 || w.length > 7 || !w.every(x => /^[\p{L}’'-]+$/u.test(x))) return null;
  const inf = (x: string) => x.length > 3 && /(en|gaan|staan|slaan|doen|zien|zijn)$/.test(x), last = w.reduce((a, x, i) => (inf(x) ? i : a), -1);
  const can = w.filter((x, i) => i !== last && x.length > 2 && !SMALL.has(x.toLowerCase()) && !OPEN.has(x.toLowerCase())); if (!can.length) return null;
  const gap = can.reduce((a, x) => (x.length > a.length ? x : a)); if (w.filter(x => x === gap).length > 1) return null;
  return {gap, rest: w.filter(x => x !== gap && !OPEN.has(x.toLowerCase())), verb: last >= 0, open: w.some(x => OPEN.has(x.toLowerCase()))};
}
/** The variants of one topic this word can be practised in. [] = the word does not fit (or a form is missing). */
export function plansFor(w: Word, topic: TopicCode | null, active: TopicCode[] = []): Plan[] {
  const g = w.grammar || null, pos = posOf(g, w.pos), meaning = clean(w.translation).slice(0, 80), out: Plan[] = [];
  const add = (variant: string, form: Form, target: string[] | null, x: Omit<Partial<Plan>, 'variant' | 'form' | 'target'> & {say: string; cue: string; instruction: string; notes: Note[]}) => {
    if (target?.length && target.every(Boolean)) out.push({wordId: w.id, term: w.term, meaning, topic, also: [], must: [], forms: [], senses: senses(w.translation), ...(v ? {use: g?.use, long: isLong(v.inf, g?.use)} : {}), ...x, say: x.say + need, variant, form, target}); };
  const v = pos === 'verb' ? verbOf(w) : null, need = v ? [needText(v.inf, senses(w.translation), g?.use), verbTip(v.inf)].filter(Boolean).map(x => ' ' + x).join('') : '';
  if (v) {
    const facts = verbFacts(v), extra = (v.reflexive ? ' with its reflexive pronoun (not in braces)' : '') + (v.prep ? ` with its preposition "${v.prep}"` : ''), must = v.prep ? [v.prep] : [], base = {cue: w.term, instruction: VERB, forms: facts, must, reflexive: v.reflexive, verb: v};
    const two = v.part ? ` The verb is separable: both parts in braces, the second one at the end of the clause.` : '';
    const sepNote: Note[] = v.part ? [{k: 'Het werkwoord {0} is scheidbaar: “{1}” staat achteraan.', a: [v.inf, v.part]}] : [];
    const present = (i: 0 | 1 | 2 | 3) => add('present-' + i, 'conjugate', v.present[i], {...base, tense: 'tegenwoordige tijd', person: i, fact: {f: '', tense: 'present', n: n(i)}, notes: topic === 'nl-separable' ? sepNote : [{k: 'Tegenwoordige tijd van {0} bij “{1}”: {2}.', a: [v.inf, WHO_NL[i], (v.present[i] || []).join(' … ')]}],
      say: `Main clause in the PRESENT tense with the verb "${w.term}"${extra}. Subject: ${WHO[i]}. Write the form as ${br(v.present[i] || [])}.${two}`});
    const past = (k: 'sg' | 'pl') => { const t = k === 'sg' ? v.pastSg : v.pastPl; add('past-' + k, 'conjugate', t, {...base, tense: 'verleden tijd', fact: {f: '', tense: 'past', n: k}, notes: topic === 'nl-separable' ? sepNote : [{k: 'Verleden tijd van {0}: {1} (enkelvoud), {2} (meervoud).', a: [v.inf, (v.pastSg || []).join(' … '), (v.pastPl || []).join(' … ')]}],
      say: `Main clause in the SIMPLE PAST (imperfectum) with the verb "${w.term}"${extra}. Subject: ${k === 'sg' ? '"ik", "hij", "zij" (she) or a singular noun' : WHO[3]}. Include a time expression for the past that fits the action ("vorig jaar" only for something big or long; one time on a day of the week = "afgelopen maandag", never "op maandag"). Write the form as ${br(t || [])}.${two}`}); };
    const perfect = () => { if (v.aux) add('participle', 'conjugate', [v.participle], {...base, tense: 'voltooide tijd', notes: [{k: 'Het voltooid deelwoord van {0} is {1}.', a: [v.inf, v.participle]}], ...(v.aux === 'H' || v.aux === 'Z' ? {aux: v.aux} : {}),
      say: `PERFECT tense (voltooide tijd) with the verb "${w.term}"${extra}; the form of ${v.aux === 'Z' ? 'zijn' : v.aux === 'H' ? 'hebben' : 'hebben or zijn (the one that is right here)'} is also in the sentence, not in braces. Write the past participle as {${v.participle}}.`}); };
    // v167: "de buren fietsen (fietsen)": the hint is the answer, so not for we, jullie and zij
    if (topic === 'nl-present') ([0, 1, 2, 3] as const).filter(i => (v.present[i]?.[1] || '') + v.present[i]?.[0] !== v.inf).forEach(present);
    // v167: the past tense of a separable verb is two topics at once: only when both are chosen
    if (topic === 'nl-past' && (!v.part || active.includes('nl-separable'))) { past('sg'); past('pl'); }
    if (topic === 'nl-participle') perfect();
    // v165: one grammar topic at a time: the past tense of a separable verb only when the past tense is chosen too
    if (topic === 'nl-separable' && v.part) { ([2, 3, 0, 1] as const).forEach(present); if (active.includes('nl-past')) { past('sg'); past('pl'); } }
    // v160: word order. The learner gets the subject, the other parts and the infinitive; the first word is given. The right
    // form comes from the stored forms; the target is put together after writing (check.ts writtenOrder).
    if (!v.reflexive && topic === 'nl-inversion') for (const i of [0, 2, 3, 1] as const) { const f = v.present[i === 1 ? 0 : i]; if (!f) continue;   // jij belt → bel jij
      add('inv-' + i, 'order', ['?'], {cue: v.inf, instruction: ORDER, tense: 'tegenwoordige tijd', verb: v, person: i, must, forms: facts, order: {kind: 'inv', verb: f[0], part: f[1] || '', inf: v.inf}, notes: v.part ? sepNote : [],
        say: `WORD ORDER. First think of a plan, an agreement or a habit that people really tell each other with this verb ("Morgen eten we bij mijn ouders", "Na het werk haal ik de kinderen op"). Something nobody plans (to discover, to win, to complain, to admit) starts with Soms, Vaak, Elke winter, Aan het eind van de maand: "Soms klagen de buren over de muziek". Main clause in the PRESENT tense with the verb "${w.term}". ${i === 1 ? 'It is an agreement about who does what ("Straks bel jij de loodgieter"), never something the other person knows, loses, forgets or feels. ' : ''}It starts with a time expression (such as Morgen, Vanavond, Na het werk, Om acht uur), then "${f[0]}", then the subject (${WHO_ORDER[i]}), then ONE other part (TWO only when the sentence really needs both)${v.prep ? `; one starts with "${v.prep}"` : ''}${f[1] ? `, and at the very end "${f[1]}"` : ''}. Nothing in braces. Fill in "start" (everything before the verb), "subject" and "parts" (the parts between the subject and the end, in order; each part is one object, time or place).`}); }
    if (topic === 'nl-subclause' && !v.reflexive) for (const i of [0, 2, 3] as const) { const f = v.present[i]; if (!f) continue; const fin = (f[1] || '') + f[0];
      add(`sub-${i}`, 'order', ['?'], {cue: v.inf, instruction: ORDER, tense: 'tegenwoordige tijd', verb: v, person: i, must, forms: facts, order: {kind: 'sub', verb: fin, part: '', inf: v.inf}, notes: [],
        say: `WORD ORDER in a subordinate clause. Use the conjunction "${CONJ_FOR[i]}"${CONJ_SAY[CONJ_FOR[i]]}.${i === 3 ? OR_BECAUSE + '.' : ''} Write: a short main clause, the conjunction, the subject (${WHO_ORDER[i]}), then ONE other part (TWO only when the sentence really needs both)${v.prep ? `; one starts with "${v.prep}"` : ''}, and "${fin}" as the very last word (PRESENT tense of "${w.term}"); nothing after the verb. Nothing in braces. Fill in "start" (everything up to and including the conjunction), "subject" (of the subordinate clause) and "parts" (the parts between the subject and the verb, in order; each part is one object, time or place).`}); }
    if (topic === 'nl-aux' && (v.aux === 'H' || v.aux === 'Z') && v.participle) for (const i of [0, 2, 3] as const) { const a = v.aux as 'H' | 'Z';
      add('aux-' + i, 'conjugate', [AUX[a][i]], {cue: 'hebben / zijn', instruction: 'Vul de goede vorm van hebben of zijn in.', tense: 'voltooide tijd', aux: a, person: i, must: [v.participle, ...must], reflexive: v.reflexive, forms: [...AUX.H, ...AUX.Z].map(f => ({f})),
        notes: [{k: '“{0}” krijgt in de voltooide tijd {1}.', a: [v.inf, a === 'H' ? 'hebben' : 'zijn']}], say: `PERFECT tense (voltooide tijd) with the past participle "${v.participle}" of "${w.term}"${extra}. Subject: ${WHO[i]}. Write the auxiliary as {${AUX[a][i]}}; the participle is not in braces.`}); }
    if (topic === 'nl-modal') Object.entries(MODAL).forEach(([m, f]) => ([0, 2, 3] as const).filter(i => f[i] !== m).forEach(i => add(`${m}-${i}`, 'conjugate', [f[i]], {cue: m, instruction: VERB, tense: 'tegenwoordige tijd', person: i, must: [v.inf, ...must], reflexive: v.reflexive, fact: {f: '', tense: 'present', n: n(i)},
      forms: [...[0, 1, 2, 3].map(k => ({f: f[k], tense: 'present' as const, n: n(k)})), {f: f[4], tense: 'past', n: 'sg'}, {f: f[5], tense: 'past', n: 'pl'}, {f: m}, ...(m === 'willen' ? [{f: 'wou', tense: 'past' as const, n: 'sg' as const}] : [])],
      notes: [{k: 'Tegenwoordige tijd van {0} bij “{1}”: {2}.', a: [m, WHO_NL[i], f[i]]}, {k: 'Het andere werkwoord staat achteraan, als heel werkwoord: {0}.', a: [v.inf]}],
      say: `Main clause in the PRESENT tense with the modal verb "${m}" and the infinitive "${v.inf}"${extra} at the end, in one piece. Subject: ${WHO[i]}. Write the modal verb as {${f[i]}}; the infinitive is not in braces.`})));
    if (topic === 'nl-negation') add('niet', 'choice', ['niet'], {cue: '', instruction: 'Kies niet of geen.', options: ['niet', 'geen'], notes: [{k: '“Niet” gebruik je bij een werkwoord, een bijvoeglijk naamwoord of een woord met de, het of mijn.'}],
      say: `NEGATIVE sentence that says something does not happen, with the verb "${w.term}" (any correct form). Only the negation in braces: {niet}. There is no noun without article after it.`});
    if (!topic && meaning) add('word', 'word', [v.inf], {cue: meaning, instruction: 'Vul het ontbrekende woord in.', hint: ['heel werkwoord'], verb: v, must, reflexive: v.reflexive, forms: facts, notes: [{k: '{0} = {1}', a: [w.term, meaning]}],
      say: `Sentence with a form of willen, moeten, kunnen, gaan or mogen, and the whole infinitive at the end${extra}: {${v.inf}} (meaning: ${meaning}). ${LEAD}`});
  }
  if (pos === 'noun') {
    const noun = clean(w.term).replace(/^(de|het|een)\s+/i, ''), a = clean(g?.article).toLowerCase() || (/^(de|het)\s/i.exec(w.term)?.[1].toLowerCase() ?? ''), pl = clean(g?.plural).replace(/^de\s+/i, '');
    const ok = /^[\p{L}’'-]+$/u.test(noun) && (a === 'de' || a === 'het') && noun.toLowerCase() !== pl.toLowerCase();
    if (topic === 'nl-article' && ok) add('article', 'choice', [a], {cue: '', instruction: 'Kies de of het.', options: ['de', 'het'], must: [noun], notes: [{k: 'Het is: {0}.', a: [`${a} ${noun}`]}],
      say: `Use the SINGULAR noun "${noun}" with its definite article, written as {${a}} directly before the noun: {${a}} ${noun}. It is a thing both speakers know, so that "een" would be strange. No adjective in between; no form such as "dit" or "deze" for this noun.`});
    // v167: not with a profession or role: "ze is geen moeder" and "ze is niet moeder" are both possible
    if (topic === 'nl-negation' && ok && !isRole(noun)) add('geen', 'choice', ['geen'], {cue: '', instruction: 'Kies niet of geen.', options: ['niet', 'geen'], must: [noun], notes: [{k: '“Geen” staat voor een woord zonder lidwoord, of waar je anders “een” zegt.'}],
      say: `NEGATIVE sentence with the noun "${noun}" without de/het. Write the negation as {geen} directly before the noun: {geen} ${noun}. It must be normal to be without it.`});
    if (!topic && ok && meaning) add('word', 'word', [noun], {cue: meaning, instruction: 'Vul het ontbrekende woord in.', forms: [{f: noun, n: 'sg'}, ...(pl ? [{f: pl, n: 'pl' as const}] : [])], notes: [{k: '{0} = {1}', a: [`${a} ${noun}`, meaning]}],
      say: `Use the SINGULAR noun "${noun}" (meaning: ${meaning}) with a word such as "${a}", "een" or "mijn" before it; only the noun in braces: {${noun}}. ${LEAD}`});
    if (!topic && ok && !MASS.has(noun.toLowerCase()) && /^[\p{L}’'-]+$/u.test(pl) && meaning) add('plural', 'word', [pl], {cue: meaning, instruction: 'Vul het ontbrekende woord in.', hint: ['meervoud'], fact: {f: '', n: 'pl'}, forms: [{f: noun, n: 'sg'}, {f: pl, n: 'pl'}], notes: [{k: '{0} = {1}', a: [`${a} ${noun}`, meaning]}, {k: 'Het meervoud van {0} is {1}.', a: [noun, pl]}],
      say: `Use the PLURAL noun {${pl}} (meaning: ${meaning}) in a situation in which people really talk about several of them; the rest of the sentence shows that it is more than one. ${LEAD}`});
  }
  if (pos === 'adjective') {
    const b = clean(g?.base || w.term), e = clean(g?.inflected), one = /^[\p{L}’'-]+$/u, forms: Fact[] = [b, e, clean(g?.comparative), clean(g?.superlative)].filter(Boolean).map(f => ({f}));
    if (topic === 'nl-adjective' && one.test(b) && one.test(e) && b !== e) { const x = {cue: b, instruction: WORD, forms};
      const withE: Note[] = [{k: 'Met -e: voor een de-woord, een meervoud, of na het, dit, dat en mijn.'}], bare: Note[] = [{k: 'Zonder -e: na “een” of “geen” bij een het-woord, of als het woord achter het naamwoord staat.'}];
      add('e-de', 'inflect', [e], {...x, notes: withE, say: `Write {${e}} directly before a singular DE-noun after "een" (example: een {rode} auto). Give that noun and its article.`});
      add('e-het', 'inflect', [e], {...x, notes: withE, say: `Write {${e}} directly before a singular HET-noun after "het" (example: het {rode} huis). Give that noun and its article.`});
      add('0-een', 'inflect', [b], {...x, notes: bare, say: `Write {${b}} directly before a singular HET-noun after "een" (example: een {rood} huis). Give that noun and its article.`});
      add('0-is', 'inflect', [b], {...x, notes: bare, say: `Write {${b}} after a form of zijn, worden or lijken, about something (example: De auto is {rood}).`}); }
    if (topic === 'nl-negation' && one.test(b)) add('niet', 'choice', ['niet'], {cue: '', instruction: 'Kies niet of geen.', options: ['niet', 'geen'], must: [b], notes: [{k: '“Niet” gebruik je bij een werkwoord, een bijvoeglijk naamwoord of een woord met de, het of mijn.'}],
      say: `NEGATIVE sentence that says something is not "${b}": {niet} ${b}. No noun after "${b}".`});
    if (!topic && one.test(b) && meaning) add('word', 'word', [b], {cue: meaning, instruction: 'Vul het ontbrekende woord in.', forms, notes: [{k: '{0} = {1}', a: [b, meaning]}], say: `Write {${b}} (meaning: ${meaning}) after a form of zijn, worden or lijken, about something for which it is typical. ${LEAD}`});
  }
  // v167: too few verbs with zijn in the list → a verb everybody knows, with this word in the sentence
  if (topic === 'nl-aux' && (pos === 'noun' || pos === 'adjective')) { const word = clean(pos === 'noun' ? w.term.replace(/^(de|het|een)\s+/i, '') : g?.base || w.term);
    // the writer chooses the verb that goes with the word (proef: with a verb fixed by the code people "came to the mountain")
    const list = pos === 'noun' ? ['gaan', 'komen', 'blijven', 'vertrekken'] : ['worden', 'blijven'];
    if (/^[\p{L}’'-]+$/u.test(word)) for (const i of [0, 2, 3] as const)
      add(`aux-zijn-${i}`, 'conjugate', [AUX.Z[i]], {cue: 'hebben / zijn', instruction: 'Vul de goede vorm van hebben of zijn in.', tense: 'voltooide tijd', aux: 'Z', person: i, known: list, long: true, must: [word], forms: [...AUX.H, ...AUX.Z].map(f => ({f})), notes: [{k: '“{0}” krijgt in de voltooide tijd {1}.', a: [list[0], 'zijn']}],
        say: `PERFECT tense (voltooide tijd) with ONE of these past participles, the one that is most natural here: ${list.map(x => `"${ZIJN[x]}"`).join(', ')}. Also use ${pos === 'noun' ? `the noun "${word}" (singular). First think of an ordinary event with this noun, then decide where it goes: in this sentence only when people really say it like that, otherwise in one short simple sentence before it ("De melk is op. Mijn broer {is} naar de winkel gegaan.")` : `the adjective "${word}" (unchanged, not before a noun)`}. Subject: ${WHO[i]}. Write the auxiliary as {${AUX.Z[i]}}; the participle is not in braces.`}); }
  // v192: word order with a word of the list and a verb everybody knows; the writer chooses the pair, the code finds the verb back (check.ts writtenOrder)
  if ((topic === 'nl-inversion' || topic === 'nl-subclause') && pos === 'noun') { const noun = clean(w.term).replace(/^(de|het|een)\s+/i, ''), inv = topic === 'nl-inversion';
    if (/^[\p{L}’'-]+$/u.test(noun)) for (const i of (inv ? [0, 2, 3, 1] : [0, 2, 3]) as (0 | 1 | 2 | 3)[])
      add(`${inv ? 'inv' : 'sub'}-w-${i}`, 'order', ['?'], {cue: '', instruction: ORDER, tense: 'tegenwoordige tijd', person: i, known: EVERYDAY_VERBS, must: [noun], order: {kind: inv ? 'inv' : 'sub', verb: '', part: '', inf: ''}, notes: [],
        say: `WORD ORDER, PRESENT tense. Choose ONE of these verbs, the one with which people really say something here: ${EVERYDAY_VERBS.map(x => EVERYDAY[x].present[i === 1 ? 0 : i]![0]).join(', ')} (in exactly this form, no separable verb such as "neem … mee"). ${inv
          ? `Main clause that starts with a time expression, then the verb, then the subject (${WHO_ORDER[i]}), then ONE or TWO other parts. First think of a plan, an agreement or a habit that people really tell each other ("Vanavond eten we bij mijn ouders", "Na het werk haal ik mijn dochter van school"${i === 1 ? '; with "jij" always an agreement about who does what: "Morgen kook jij voor de kinderen"' : ''}). Fill in "start" (everything before the verb), "subject" and "parts" (the parts after the subject, in order; each part is one object, time or place).`
          : `A short main clause, the conjunction "${KNOWN_CONJ[i as 0 | 2 | 3][0]}" (${KNOWN_CONJ[i as 0 | 2 | 3][1]}), the subject (${WHO_ORDER[i]}), then ONE or TWO other parts, and the verb as the very last word. Fill in "start" (everything up to and including the conjunction), "subject" (of the subordinate clause) and "parts" (the parts between the subject and the verb, in order; each part is one object, time or place).`} Nothing in braces.`}); }
  // v160: an expression, practised as vocabulary: its most telling word is missing, in a situation that fits
  if (!topic && !v && !out.length && clean(w.term).split(' ').length > (pos === 'noun' ? 2 : 1)) { const x = expressionGap(w.term);
    if (x && meaning) add('expression', 'expression', [x.gap], {cue: meaning, instruction: 'Vul het ontbrekende woord van de uitdrukking in.', must: x.rest, forms: [{f: x.gap}], notes: [{k: '{0} = {1}', a: [clean(w.term), meaning]}],
      say: `FIXED EXPRESSION "${clean(w.term)}" (meaning: ${meaning}). One or two short sentences in a situation in which people really say this. ${x.verb ? 'The infinitive stays whole: use it with ik ga, ik wil, we moeten, kun je … (what people say here; "Laten we" only for something people decide to do together). ' : ''}Keep all words of the expression unchanged${x.open ? ' (instead of "iemand", "iets", "zich": what fits)' : ''}; only {${x.gap}} in braces.`}); }
  if (pos === 'adverb' && !topic && meaning && /^[\p{L}’'-]+$/u.test(clean(w.term))) add('word', 'word', [clean(w.term)], {cue: meaning, instruction: 'Vul het ontbrekende woord in.', notes: [{k: '{0} = {1}', a: [w.term, meaning]}], say: `Use the adverb {${clean(w.term)}} (meaning: ${meaning}). ${LEAD}`});
  return out;
}
export const fits = (words: Word[], topic: TopicCode | null) => words.filter(w => plansFor(w, topic).length).length;

export type Used = {vocab_id: string; topic: string | null; variant: string; /** v160: the day the learner got it; empty = still in stock */ used_on?: string | null};
/** v160: the repetition of one combination (word + grammar; topic '' = vocabulary), kept by the database. */
export type Combo = {vocab_id: string; topic: string; step: number; due_on: string; done_at?: string | null};
export const comboKey = (vocab: string, topic: string | null | undefined) => vocab + '|' + (topic || '');
/** Same word, grammar and form: at most this many sentences in stock (sentences already used do not count). */
export const PER_COMBINATION = 3;
export const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
/** v192: grammar the learner made mistakes with in the lesson has a second turn; only grammar the teacher chose. */
export type Wrong = {topic: string; words: string[]; /** the right sentences of the lesson: choose the fixed sentence with the same words */ said?: string[]};
export function turnsOf<T extends string>(topics: T[], wrong: Wrong[] = []): T[] {
  const first = wrong.map(f => f.topic as T).filter((x, i, l) => topics.includes(x) && l.indexOf(x) === i), rest = topics.filter(x => !first.includes(x)), half = Math.ceil(rest.length / 2);
  return !first.length || !rest.length ? [...first, ...rest] : [...first, ...rest.slice(0, half), ...first, ...rest.slice(half)];
}
/** The next exercises. v160: first a new sentence for every repetition that is due before `until` and has none in stock; then
 *  the chosen topics in turn, every fourth one vocabulary (without a topic only vocabulary), the least practised word and
 *  form first. Finished combinations and mastered words are left out; only when nothing else fits a chosen topic, a mastered word
 *  helps with grammar it was never practised with. Fewer combinations than asked → fewer exercises, never invented words. */
export function planExercises(words: Word[], topics: TopicCode[], count: number, used: Used[] = [], seed = '', combos: Combo[] = [], until = '', wrong: Wrong[] = []): Plan[] {
  const turns = turnsOf(topics, wrong), slips = new Set(wrong.flatMap(f => f.words.map(w => comboKey(w, f.topic))));   // v192: the word of the mistake goes first
  const out: Plan[] = [], times = new Map<string, number>(), left = new Map<string, number>(), per = new Map<string, number>(), stock = new Map<string, number>(), inc = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) || 0) + 1);
  const key = (w: string, t: string | null, v: string) => `${w}|${t || ''}|${v}`;
  for (const u of used) { inc(times, key(u.vocab_id, u.topic, u.variant)); inc(per, u.vocab_id); if (!u.used_on) { inc(left, key(u.vocab_id, u.topic, u.variant)); inc(stock, comboKey(u.vocab_id, u.topic)); } }
  const done = new Set(combos.filter(c => c.done_at).map(c => comboKey(c.vocab_id, c.topic)));
  const mastered = new Set(words.filter(w => w.status === 'mastered').map(w => w.id)), met = new Set(combos.map(c => comboKey(c.vocab_id, c.topic)));
  const pool = new Map<TopicCode | null, Plan[]>([...topics, null].map(t => [t as TopicCode | null, words.filter(w => !done.has(comboKey(w.id, t))).flatMap(w => plansFor(w, t as TopicCode | null, topics))]));
  // v167: the right answer of a choice (niet or geen, de or het, hebben or zijn) is not always the same; zijn first, it is refused more often
  const cls = (p: Plan) => (p.form === 'choice' ? p.target[0] : p.topic === 'nl-aux' ? p.aux || '' : ''), lean = (p: Plan) => { const c = cls(p); if (!c) return 0; const l = out.filter(o => o.topic === p.topic), same = l.filter(o => cls(o) === c).length, d = same * 2 - l.length + (c === 'H' ? 2 : 0); return d > 0 ? d * 1100 : 0; };
  const kindOf = new Map(words.map(w => [w.id, posOf(w.grammar, w.pos) || ''])), taken = new Set<string>(), add = (p: Plan) => { out.push(p); taken.add(key(p.wordId, p.topic, p.variant)); inc(per, p.wordId); inc(stock, comboKey(p.wordId, p.topic)); };
  const next = (t: TopicCode | null, word?: string, last = false) => { let best: Plan | null = null, score = Infinity;
    for (const p of pool.get(t) || []) { const k = key(p.wordId, t, p.variant), n = times.get(k) || 0; if (word && p.wordId !== word || mastered.has(p.wordId) && (!last || !t || met.has(comboKey(p.wordId, t))) || taken.has(k) || (left.get(k) || 0) >= PER_COMBINATION) continue;
      const kind = p.variant.split('-')[0], s = (stock.get(comboKey(p.wordId, t)) || 0) * 1500 + (per.get(p.wordId) || 0) * 1000 + n * 400 + out.filter(o => o.topic === t && o.variant === p.variant).length * 300 + out.filter(o => o.topic === t && o.variant.split('-')[0] === kind).length * 60 + hash(k + seed) % 100 - (slips.has(comboKey(p.wordId, t)) ? 1200 : 0)
        + lean(p) + (p.order ? (p.verb && !isEveryday(p.verb.inf) ? 9000 : 0) /* v192: only when there is nothing else */ : p.known ? 500 : 0) + (p.person === undefined ? 0 : out.filter(o => o.person === p.person).length * 120) + (t ? 0 : out.filter(o => !o.topic && kindOf.get(o.wordId) === kindOf.get(p.wordId)).length * 700);   // v165: persons in turn; nouns, verbs, adjectives and expressions in turn
      if (s < score) { best = p; score = s; } }
    return best; };
  for (const c of combos.filter(c => !c.done_at && !mastered.has(c.vocab_id) && c.due_on <= until && !stock.get(comboKey(c.vocab_id, c.topic))).sort((a, b) => a.due_on.localeCompare(b.due_on))) { if (out.length >= count) break; const p = next((c.topic || null) as TopicCode | null, c.vocab_id); if (p) add(p); }
  for (let i = 0, turn = 0; out.length < count && i < count * 6; i++) {
    const vocab = !topics.length || i % 4 === 3, order = vocab ? [null] : [...turns.slice(turn % turns.length), ...turns.slice(0, turn % turns.length)]; if (!vocab) turn++;
    const p = order.map(t => next(t)).find(Boolean) || next(null) || topics.map(t => next(t)).find(Boolean) || topics.map(t => next(t, undefined, true)).find(Boolean); if (!p) break;
    add(p);
  }
  // v167: "kans" or "schrik" gives no ordinary sentence with gaan: the writer may take another noun of the list
  const nouns = (pool.get('nl-aux') || []).filter(p => p.known?.includes('gaan') && p.person === 0 && !mastered.has(p.wordId)), first = out.filter(p => p.known?.includes('gaan'));
  first.forEach((p, i) => { p.others = nouns.filter(o => o.wordId !== p.wordId).map(o => [hash(o.wordId + seed + i), o] as const).sort((a, b) => a[0] - b[0]).slice(0, 14).map(([, o]) => ({id: o.wordId, term: o.term, word: o.must[0], meaning: o.meaning, senses: o.senses || []})); });
  // v192: the same for word order: the writer sees the nouns of the list side by side
  out.forEach((p, i) => { if (!p.order || !p.known) return; p.others = (pool.get(p.topic) || []).filter(o => o.known && o.person === p.person && o.wordId !== p.wordId && !mastered.has(o.wordId)).map(o => [hash(o.wordId + seed + i), o] as const).sort((a, b) => a[0] - b[0]).slice(0, 14).map(([, o]) => ({id: o.wordId, term: o.term, word: o.must[0], meaning: o.meaning, senses: o.senses || []})); });
  return cast(out, seed);
}
const PEOPLE = [['ik'], ['jij'], ['hij', 'mijn zus', 'de buurman', 'mijn collega', 'onze docent', 'mijn vader', 'de dokter', 'mijn vriendin', 'mijn broer', 'oma'], ['we', 'mijn ouders', 'de kinderen', 'de buren', 'mijn vrienden', 'mijn collega\'s']];
/** v192: "Je hebt de tafel opgeruimd", "Jullie maken de keuken niet schoon": nobody tells people what they did themselves. */
const NOT_YOU = (p: Plan) => p.person === undefined && (p.tense === 'voltooide tijd' || p.topic === 'nl-negation');
const MIX = ['we', 'mijn moeder', 'ik', 'jij', 'de kinderen', 'hij', 'mijn collega', 'de buren', 'ik', 'mijn vriend', 'jullie', 'onze docent'];
const FIRST = ['Morgen', 'Op zaterdag', 'Na het werk', 'Vanavond', 'In het weekend', 'Om acht uur', 'Volgende week', 'Straks', 'Elke ochtend', 'Overmorgen', 'Op maandag', 'Na het eten'];
const HABIT = ['Soms', 'Vaak', 'In de zomer', 'Aan het eind van de maand'];   // v192: nobody plans to forget, lose or earn something at eight o'clock
const PASTS = ['gisteren', 'vorige week', 'gisteravond', 'afgelopen weekend', 'afgelopen maandag', 'gistermiddag', 'afgelopen vrijdag', 'vanochtend'], LONG = ['vorig jaar', 'vorige maand', 'twee jaar geleden', 'afgelopen zomer'];   // v167: "vorig jaar" only for something big (verhuizen), not for cleaning the kitchen
/** v165: who and when, handed out in turn by the code: the model on its own always takes "mijn zus" and "morgen". */
export function cast(plans: Plan[], seed = ''): Plan[] {
  const start = hash(seed) % 7, n = [0, 0, 0, 0]; let mix = start, first = start, past = start;
  // v167: belden → never "hij": the number of the form decides (one person: ik, hij or mijn zus in turn)
  const person = (p: Plan) => p.person ?? (p.form !== 'conjugate' || !p.fact?.n ? undefined : p.fact.n === 'pl' ? 3 : 2);
  const anyone = (p: Plan) => { let w = MIX[mix++ % MIX.length]; while (NOT_YOU(p) && /^(jij|jullie)$/.test(w)) w = MIX[mix++ % MIX.length]; return w; };
  return plans.map(p => ({...p, who: person(p) === undefined ? anyone(p) : PEOPLE[person(p)!][(start + n[person(p)!]++) % PEOPLE[person(p)!].length], when: p.order?.kind === 'inv' ? [FIRST[first++ % FIRST.length], FIRST[(first + 4) % FIRST.length], HABIT[first % HABIT.length]].join(' / ') : p.tense === 'verleden tijd' ? p.long && past % 2 ? LONG[(past++ >> 1) % LONG.length] : PASTS[past++ % PASTS.length] : ''}));
}
