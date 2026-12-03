// v100: ONE grammar-curriculum register for all six learning languages (nl, pt, en, es, fr, de), A0 entry phase → C2.
// Dutch (nt2-*) and Brazilian Portuguese (ptbr-*) keep their existing topics and STABLE ids (v64/v68) and only get the
// topics of the A1–C2 proposal they did not have yet; English, Spanish, French and German come from the proposal.
// Every topic has a title in each explanation language and examples in the target language. Pure data, no AI.
import {NT2} from './nt2.ts';
import {PTBR} from './ptbr.ts';
import EN from './data/en.ts';
import ES from './data/es.ts';
import FR from './data/fr.ts';
import DE from './data/de.ts';
import {ADDED as NL_ADDED, TITLES as NL_TITLES} from './data/nl.ts';
import {ADDED as PT_ADDED, TITLES as PT_TITLES} from './data/pt.ts';
import LEGACY_ROWS from './data/legacy.ts';

export const EXPLAIN = ['nl', 'en', 'pt', 'es', 'fr', 'de'] as const;
export type XL = typeof EXPLAIN[number];
export type Level = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2' | '-';
/** Stages of every learning line; "A0 → A1" is the (optional) A0 entry phase up to A1. */
export const STAGES = ['A0 → A1', 'A1 → A2', 'A2 → B1', 'B1 → B2', 'B2 → C1', 'C1 → C2', 'Doorlopende leerlijnen'];
const STAGE_OF: Record<Level, string> = {A1: STAGES[0], A2: STAGES[1], B1: STAGES[2], B2: STAGES[3], C1: STAGES[4], C2: STAGES[5], '-': STAGES[6]};
/** Code prefix of the structured curriculum per learning language. */
export const PREFIX: Record<string, string> = {nl: 'nt2-', pt: 'ptbr-', en: 'en-', es: 'es-', fr: 'fr-', de: 'de-'};
/** Sort base of v100 rows in curriculum_goals (v64 NT2 used 1000+, v68 Portuguese 2000+). */
export const SORT_BASE: Record<string, number> = {nl: 1500, pt: 2500, en: 3000, es: 4000, fr: 5000, de: 6000};

export type CTopic = {code: string; subject: string; level: Level; stage: string; n: number; titles: Partial<Record<XL, string>>;
  ex: string[]; sub: string[]; keys: string[]; added: boolean};

const lines = (s: string) => s.split('\n').map(l => l.trim()).filter(Boolean).map(l => l.split('|').map(x => x.trim()));
function parseCode(code: string): {level: Level; n: number} {
  const m = /-(a1|a2|b1|b2|c1|c2|dl)-(\d+)$/.exec(code);
  if (!m) throw new Error('bad curriculum code ' + code);
  return {level: (m[1] === 'dl' ? '-' : m[1].toUpperCase()) as Level, n: Number(m[2])};
}
/** AI-memory categories (same keys as lib/analysis/core.ts) derived from the English title. */
const KEY_RULES: [RegExp, string][] = [
  [/object pronoun|clitic|pronoun position|placement of object/i, 'object_pronouns'], [/pronoun|pronominal/i, 'pronouns'],
  [/article|partitive/i, 'articles'], [/gender/i, 'gender'], [/plural/i, 'plural'], [/agreement/i, 'agreement'],
  [/subjunctive|konjunktiv/i, 'subjunctive'], [/conditional|counterfactual|hypothes|wish/i, 'conditional'],
  [/passive/i, 'passive'], [/relative/i, 'relative_clause'], [/reported|indirect speech|indirect question/i, 'reported_speech'],
  [/past perfect|pluperfect|plus-que|plusquam/i, 'pluperfect'], [/past|preterite|pretérito|imparfait|imperfect|perfekt|passé|narrative/i, 'past_tense'],
  [/present/i, 'present_tense'], [/future/i, 'future'], [/modal/i, 'modal_verbs'], [/imperative/i, 'imperative'],
  [/reflexive/i, 'reflexive'], [/separable/i, 'separable_verbs'], [/preposition/i, 'prepositions'],
  [/compar|superlative/i, 'comparison'], [/adjective/i, 'adjectives'], [/question/i, 'questions'], [/negation|negative/i, 'negation'],
  [/word order|inversion|verb-second|bracket|prefield|middle field|marked order|focus|cleft/i, 'word_order'],
  [/subordinate|clause/i, 'subordinate_clause'], [/connector|conjunction|linking/i, 'connectors'],
  [/infinitive|gerund|participle/i, 'infinitive'], [/register|style|genre/i, 'register'], [/idiom|collocation|phraseolog/i, 'collocations'],
  [/ser.*estar/i, 'ser_estar'], [/por.*para/i, 'por_para'], [/nominali/i, 'nominalization'], [/cohesion|reference/i, 'reference'],
  [/accusative|dative|genitive|nominative|declension/i, 'cases'], [/possess/i, 'possessives'], [/demonstrativ/i, 'demonstratives'],
  [/quantif|quantit|countab|indefinite/i, 'indefinites'], [/obligation|advice|request|\bcan\b/i, 'modal_verbs'], [/phrasal/i, 'collocations'],
  [/concession|consequence|result|cause/i, 'connectors'], [/ellipsis|substitution|gapping|enumeration|parallel/i, 'sentence_structure'],
  [/irony|implicit|stance|pragmatic|particle/i, 'pragmatics'], [/aspect|tense/i, 'aspect'],
];
const keysOf = (en: string) => [...new Set(KEY_RULES.filter(([re]) => re.test(en)).map(([, k]) => k))].slice(0, 3);

function added(subject: string, text: string): CTopic[] {
  return lines(text).map(([code, nl, en, pt, es, fr, de, ex]) => {
    const {level, n} = parseCode(code);
    return {code, subject, level, stage: STAGE_OF[level], n, titles: {nl, en, pt, es, fr, de}, ex: ex ? [ex] : [], sub: [], keys: keysOf(en), added: true};
  });
}
const nlT = new Map(lines(NL_TITLES).map(([c, en, pt, es, fr, de]) => [c, {en, pt, es, fr, de}]));
const ptT = new Map(lines(PT_TITLES).map(([c, en, es, fr, de]) => [c, {en, es, fr, de}]));

export const CURRICULUM: CTopic[] = [
  ...NT2.map(t => ({code: t.code, subject: 'nl', level: t.level as Level, stage: t.stage, n: t.n, titles: {nl: t.title, ...nlT.get(t.code)},
    ex: [], sub: t.sub, keys: t.keys || [], added: false})),
  ...added('nl', NL_ADDED),
  ...PTBR.map(t => ({code: t.code, subject: 'pt', level: t.level as Level, stage: t.stage, n: t.n, titles: {nl: t.title, pt: t.pt, ...ptT.get(t.code)},
    ex: t.ex, sub: t.sub, keys: t.keys || [], added: false})),
  ...added('pt', PT_ADDED),
  ...added('en', EN), ...added('es', ES), ...added('fr', FR), ...added('de', DE),
];
export const BY_CODE = new Map(CURRICULUM.map(t => [t.code, t]));

/** A code of the structured curriculum (lower-case level: nt2-a1-01, en-c2-12) — older standard goals use upper-case
 *  levels (en-A1-gr-1) and are therefore never mistaken for it. */
export const STRUCTURED = /^(nt2|ptbr|en|es|fr|de)-(a1|a2|b1|b2|c1|c2|dl)-\d+$/;
/** v100: older v34 goals (en/es/fr/de) → the new topics that cover them. */
export const LEGACY: [string, string[]][] = lines(LEGACY_ROWS).map(([o, n]) => [o, n.split(/\s+/)]);
export const LEGACY_OLD = new Set(LEGACY.map(([o]) => o));

/** Title in an explanation language (falls back to Dutch, the stored title). */
export const titleIn = (t: CTopic, lang: string) => t.titles[lang as XL] || t.titles.nl || t.code;
/** Description stored in curriculum_goals for a v100 topic: the target-language example(s). */
export const addedDescription = (t: CTopic) => t.ex.map(e => 'Voorbeeld: ' + e).join('\n');
