// v155: which exercise is made with which word. The CODE chooses the word, the grammar and the exact form (from the forms
// stored with the approved word); the AI only writes a sentence around it. Pure and unit-tested, no AI, no database.
import type {Grammar} from '../vocab/detect.ts';
import {posOf} from '../vocab/forms.ts';
import type {Note} from '../grammar.ts';
import type {TopicCode} from './topics.ts';

export type Word = {id: string; term: string; translation: string; pos?: string | null; grammar?: Grammar | null};
export type Tense = 'present' | 'past';
/** One stored form of the word and what it means: used to see why another answer fits, and to tell a typo from another form. */
export type Fact = {f: string; tense?: Tense; n?: 'sg' | 'pl'};
/** conjugate = verb form · inflect = form of a noun or adjective · word = missing word from the list · choice = de/het, niet/geen */
export type Form = 'conjugate' | 'inflect' | 'word' | 'choice';
export type Plan = {wordId: string; term: string; meaning: string; topic: TopicCode | null; form: Form; variant: string; target: string[]; /** other spellings that are always right (jij kunt / kan) */ also: string[][];
  cue: string; instruction: string; options?: string[]; /** instruction for the writer */ say: string; /** words that must be in the sentence */ must: string[]; person?: 0 | 1 | 2 | 3; fact?: Fact; forms: Fact[]; notes: Note[]; aux?: 'H' | 'Z'; reflexive?: boolean};

const clean = (s: unknown) => String(s || '').replace(/\s+/g, ' ').trim();
const REFL = ['me', 'je', 'zich', 'ons', 'je', 'zich'];
export type Verb = {inf: string; part: string; reflexive: boolean; prep: string; aux: string; present: (string[] | null)[]; pastSg: string[] | null; pastPl: string[] | null; participle: string};
/** The stored verb forms, taken apart: "belde op" → ["belde", "op"]. A form that does not fit the infinitive is not used. */
export function verbOf(w: Word): Verb | null {
  const g = w.grammar; if (!g || posOf(g, w.pos) !== 'verb') return null;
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
const AUX: Record<'H' | 'Z', string[]> = {H: ['heb', 'hebt', 'heeft', 'hebben'], Z: ['ben', 'bent', 'is', 'zijn']};
const WHO = ['"ik"', '"jij" (written before the verb, never after it)', 'one person or thing: "hij", "zij" or a singular noun such as "mijn zus"', 'several people or things: "wij", "zij" or a plural noun such as "mijn ouders"'];
const WHO_NL = ['ik', 'jij', 'hij / zij', 'wij / zij'];
const n = (i: number): 'sg' | 'pl' => (i === 3 ? 'pl' : 'sg');
const VERB = 'Vul de goede vorm van het werkwoord in.', WORD = 'Vul de goede vorm van het woord in.';
const br = (t: string[]) => t.map(x => `{${x}}`).join(' … ');

function verbFacts(v: Verb): Fact[] {
  const out: Fact[] = [], add = (t: string[] | null, tense: Tense, k: 'sg' | 'pl') => { if (t) out.push({f: t.join(' '), tense, n: k}); };
  v.present.forEach((t, i) => add(t, 'present', n(i))); add(v.pastSg, 'past', 'sg'); add(v.pastPl, 'past', 'pl');
  return [...out, {f: v.inf}, ...(v.participle ? [{f: v.participle}] : [])];
}
/** The variants of one topic this word can be practised in. [] = the word does not fit (or a form is missing). */
export function plansFor(w: Word, topic: TopicCode | null): Plan[] {
  const g = w.grammar || null, pos = posOf(g, w.pos), meaning = clean(w.translation).slice(0, 80), out: Plan[] = [];
  const add = (variant: string, form: Form, target: string[] | null, x: Omit<Partial<Plan>, 'variant' | 'form' | 'target'> & {say: string; cue: string; instruction: string; notes: Note[]}) => {
    if (target?.length && target.every(Boolean)) out.push({wordId: w.id, term: w.term, meaning, topic, also: [], must: [], forms: [], ...x, variant, form, target}); };
  const v = pos === 'verb' ? verbOf(w) : null;
  if (v) {
    const facts = verbFacts(v), extra = (v.reflexive ? ' with its reflexive pronoun (not in braces)' : '') + (v.prep ? ` with its preposition "${v.prep}"` : ''), must = v.prep ? [v.prep] : [], base = {cue: w.term, instruction: VERB, forms: facts, must, reflexive: v.reflexive};
    const two = v.part ? ` The verb is separable: both parts in braces, the second one at the end of the clause.` : '';
    const sepNote: Note[] = v.part ? [{k: 'Het werkwoord {0} is scheidbaar: “{1}” staat achteraan.', a: [v.inf, v.part]}] : [];
    const present = (i: 0 | 1 | 2 | 3) => add('present-' + i, 'conjugate', v.present[i], {...base, person: i, fact: {f: '', tense: 'present', n: n(i)}, notes: topic === 'nl-separable' ? sepNote : [{k: 'Tegenwoordige tijd van {0} bij “{1}”: {2}.', a: [v.inf, WHO_NL[i], (v.present[i] || []).join(' … ')]}],
      say: `Main clause in the PRESENT tense with the verb "${w.term}"${extra}, with a word such as nu, straks or morgen when that is natural. Subject: ${WHO[i]}. Write the form as ${br(v.present[i] || [])}.${two}`});
    const past = (k: 'sg' | 'pl') => { const t = k === 'sg' ? v.pastSg : v.pastPl; add('past-' + k, 'conjugate', t, {...base, fact: {f: '', tense: 'past', n: k}, notes: topic === 'nl-separable' ? sepNote : [{k: 'Verleden tijd van {0}: {1} (enkelvoud), {2} (meervoud).', a: [v.inf, (v.pastSg || []).join(' … '), (v.pastPl || []).join(' … ')]}],
      say: `Main clause in the SIMPLE PAST (imperfectum) with the verb "${w.term}"${extra}. Subject: ${k === 'sg' ? '"ik", "hij", "zij" (she) or a singular noun' : WHO[3]}. Include a time expression for the past. Write the form as ${br(t || [])}.${two}`}); };
    const perfect = () => { if (v.aux) add('participle', 'conjugate', [v.participle], {...base, notes: [{k: 'Het voltooid deelwoord van {0} is {1}.', a: [v.inf, v.participle]}], ...(v.aux === 'H' || v.aux === 'Z' ? {aux: v.aux} : {}),
      say: `PERFECT tense (voltooide tijd) with the verb "${w.term}"${extra}; the form of ${v.aux === 'Z' ? 'zijn' : v.aux === 'H' ? 'hebben' : 'hebben or zijn (the one that is right here)'} is also in the sentence, not in braces. Write the past participle as {${v.participle}}.`}); };
    if (topic === 'nl-present') ([0, 1, 2, 3] as const).forEach(present);
    if (topic === 'nl-past') { past('sg'); past('pl'); }
    if (topic === 'nl-participle') perfect();
    if (topic === 'nl-separable' && v.part) { present(2); past('sg'); present(3); past('pl'); }
    if (topic === 'nl-aux' && (v.aux === 'H' || v.aux === 'Z') && v.participle) for (const i of [0, 2, 3] as const) { const a = v.aux as 'H' | 'Z';
      add('aux-' + i, 'conjugate', [AUX[a][i]], {cue: 'hebben / zijn', instruction: 'Vul de goede vorm van hebben of zijn in, in de tegenwoordige tijd.', person: i, must: [v.participle, ...must], reflexive: v.reflexive, forms: [...AUX.H, ...AUX.Z].map(f => ({f})),
        notes: [{k: '“{0}” krijgt in de voltooide tijd {1}.', a: [v.inf, a === 'H' ? 'hebben' : 'zijn']}], say: `PERFECT tense (voltooide tijd) with the past participle "${v.participle}" of "${w.term}"${extra}. Subject: ${WHO[i]}. Write the auxiliary as {${AUX[a][i]}}; the participle is not in braces.`}); }
    if (topic === 'nl-modal') Object.entries(MODAL).forEach(([m, f]) => ([0, 2, 3] as const).forEach(i => add(`${m}-${i}`, 'conjugate', [f[i]], {cue: m, instruction: VERB, person: i, must: [v.inf, ...must], reflexive: v.reflexive, fact: {f: '', tense: 'present', n: n(i)},
      forms: [...[0, 1, 2, 3].map(k => ({f: f[k], tense: 'present' as const, n: n(k)})), {f: f[4], tense: 'past', n: 'sg'}, {f: f[5], tense: 'past', n: 'pl'}, {f: m}, ...(m === 'willen' ? [{f: 'wou', tense: 'past' as const, n: 'sg' as const}] : [])],
      notes: [{k: 'Tegenwoordige tijd van {0} bij “{1}”: {2}.', a: [m, WHO_NL[i], f[i]]}, {k: 'Het andere werkwoord staat achteraan, als heel werkwoord: {0}.', a: [v.inf]}],
      say: `Main clause in the PRESENT tense with the modal verb "${m}" and the infinitive "${v.inf}"${extra} at the end, in one piece. Subject: ${WHO[i]}. Write the modal verb as {${f[i]}}; the infinitive is not in braces.`})));
    if (topic === 'nl-negation') add('niet', 'choice', ['niet'], {cue: '', instruction: 'Kies niet of geen.', options: ['niet', 'geen'], notes: [{k: '“Niet” gebruik je bij een werkwoord, een bijvoeglijk naamwoord of een woord met de, het of mijn.'}],
      say: `NEGATIVE sentence that says something does not happen, with the verb "${w.term}" (any correct form). Only the negation in braces: {niet}. There is no noun without article after it.`});
    if (!topic && meaning) add('word', 'word', [v.inf], {cue: meaning, instruction: 'Vul het ontbrekende woord in.', must, reflexive: v.reflexive, forms: facts, notes: [{k: '{0} = {1}', a: [w.term, meaning]}],
      say: `Sentence with a form of willen, moeten, kunnen, gaan or mogen, and the whole infinitive at the end${extra}: {${v.inf}} (meaning: ${meaning}). The situation makes clear which verb is meant.`});
  }
  if (pos === 'noun') {
    const noun = clean(w.term).replace(/^(de|het|een)\s+/i, ''), a = clean(g?.article).toLowerCase() || (/^(de|het)\s/i.exec(w.term)?.[1].toLowerCase() ?? ''), pl = clean(g?.plural).replace(/^de\s+/i, '');
    const ok = /^[\p{L}’'-]+$/u.test(noun) && (a === 'de' || a === 'het') && noun.toLowerCase() !== pl.toLowerCase();
    if (topic === 'nl-article' && ok) add('article', 'choice', [a], {cue: '', instruction: 'Kies de of het.', options: ['de', 'het'], must: [noun], notes: [{k: 'Het is: {0}.', a: [`${a} ${noun}`]}],
      say: `Use the SINGULAR noun "${noun}" with its definite article, written as {${a}} directly before the noun: {${a}} ${noun}. It is a thing both speakers know, so that "een" would be strange. No adjective in between; no form such as "dit" or "deze" for this noun.`});
    if (topic === 'nl-negation' && ok) add('geen', 'choice', ['geen'], {cue: '', instruction: 'Kies niet of geen.', options: ['niet', 'geen'], must: [noun], notes: [{k: '“Geen” staat voor een woord zonder lidwoord, of waar je anders “een” zegt.'}],
      say: `NEGATIVE sentence with the noun "${noun}" without de/het. Write the negation as {geen} directly before the noun: {geen} ${noun}. It must be normal to be without it.`});
    if (!topic && ok && meaning) add('word', 'word', [noun], {cue: meaning, instruction: 'Vul het ontbrekende woord in.', forms: [{f: noun, n: 'sg'}, ...(pl ? [{f: pl, n: 'pl' as const}] : [])], notes: [{k: '{0} = {1}', a: [`${a} ${noun}`, meaning]}],
      say: `Use the SINGULAR noun "${noun}" (meaning: ${meaning}) with a word such as "${a}", "een" or "mijn" before it; only the noun in braces: {${noun}}. The situation makes clear which word is meant.`});
    if (!topic && ok && /^[\p{L}’'-]+$/u.test(pl)) add('plural', 'inflect', [pl], {cue: noun, instruction: WORD, fact: {f: '', n: 'pl'}, forms: [{f: noun, n: 'sg'}, {f: pl, n: 'pl'}], notes: [{k: 'Het meervoud van {0} is {1}.', a: [noun, pl]}],
      say: `Use the PLURAL noun {${pl}} after a number or a word such as "veel" or "alle".`});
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
    if (!topic && one.test(b) && meaning) add('word', 'word', [b], {cue: meaning, instruction: 'Vul het ontbrekende woord in.', forms, notes: [{k: '{0} = {1}', a: [b, meaning]}], say: `Write {${b}} (meaning: ${meaning}) after a form of zijn, worden or lijken. The situation makes clear which word is meant.`});
  }
  if (pos === 'adverb' && !topic && meaning && /^[\p{L}’'-]+$/u.test(clean(w.term))) add('word', 'word', [clean(w.term)], {cue: meaning, instruction: 'Vul het ontbrekende woord in.', notes: [{k: '{0} = {1}', a: [w.term, meaning]}], say: `Use the adverb {${clean(w.term)}} (meaning: ${meaning}).`});
  return out;
}
export const fits = (words: Word[], topic: TopicCode | null) => words.filter(w => plansFor(w, topic).length).length;

export type Used = {vocab_id: string; topic: string | null; variant: string};
/** Same word, grammar and form: at most this many stored sentences. */
export const PER_COMBINATION = 3;
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
/** The next exercises: chosen topics in turn, every fourth one vocabulary; without a topic only vocabulary. The least
 *  practised word and form first. Fewer combinations than asked → fewer exercises (words are never invented). */
export function planExercises(words: Word[], topics: TopicCode[], count: number, used: Used[] = [], seed = ''): Plan[] {
  const out: Plan[] = [], times = new Map<string, number>(), per = new Map<string, number>(), inc = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) || 0) + 1);
  const key = (w: string, t: string | null, v: string) => `${w}|${t || ''}|${v}`; for (const u of used) { inc(times, key(u.vocab_id, u.topic, u.variant)); inc(per, u.vocab_id); }
  const pool = new Map<TopicCode | null, Plan[]>([...topics, null].map(t => [t as TopicCode | null, words.flatMap(w => plansFor(w, t as TopicCode | null))]));
  const taken = new Set<string>();
  const next = (t: TopicCode | null) => { let best: Plan | null = null, score = Infinity;
    for (const p of pool.get(t) || []) { const k = key(p.wordId, t, p.variant), n = times.get(k) || 0; if (taken.has(k) || n >= PER_COMBINATION) continue;
      const kind = p.variant.split('-')[0], s = (per.get(p.wordId) || 0) * 1000 + n * 400 + out.filter(o => o.topic === t && o.variant === p.variant).length * 300 + out.filter(o => o.topic === t && o.variant.split('-')[0] === kind).length * 60 + hash(k + seed) % 100;
      if (s < score) { best = p; score = s; } }
    return best; };
  for (let i = 0, turn = 0; out.length < count && i < count * 6; i++) {
    const vocab = !topics.length || i % 4 === 3, order = vocab ? [null] : [...topics.slice(turn % topics.length), ...topics.slice(0, turn % topics.length)]; if (!vocab) turn++;
    const p = order.map(next).find(Boolean) || next(null) || topics.map(next).find(Boolean); if (!p) break;
    out.push(p); taken.add(key(p.wordId, p.topic, p.variant)); inc(per, p.wordId);
  }
  return out;
}
