// v66: reusable exercise templates per grammar topic (pure). The AI fills a proven structure instead of inventing one;
// every template names what the context must make unambiguous. Matched by keywords in the topic title (Dutch NT2
// topics and the memory's error categories). Other languages / unknown topics get the generic template.
import {ambiguityIssue, gapCount, promptTiles, sameWords, tooClose} from '../exercise.ts';
import {normAnswer} from '../answers.ts';
import {unfair} from './fair.ts';
export type Template = {id: string; type: 'fill_in' | 'conjugate' | 'multiple_choice' | 'correct_error' | 'make_sentence' | 'order'; how: string};

const T: [RegExp, Template][] = [
  [/perfectum|voltooid|hulpwerkwoord|hebben\/zijn|deelwoord|auxiliary|participle/i, {id: 'perfect', type: 'conjugate', how: 'A short coherent story about a recent day (yesterday / last weekend). Each item is one sentence with a gap for the COMPLETE perfect form (auxiliary + participle), the infinitive in brackets after the gap. Time words (gisteren, vorige week) make the perfect tense clear. Mix hebben and zijn verbs.'}],
  [/imperfectum|verleden tijd|past_tense/i, {id: 'past', type: 'conjugate', how: 'A short story or description in the past (vroeger, toen ik klein was). Gap for the past tense form, infinitive in brackets. Context makes singular/plural and the past tense obvious.'}],
  [/tegenwoordige tijd|presens|present_tense|zijn, hebben/i, {id: 'present', type: 'conjugate', how: 'A daily routine of one person or a family. Gap for the present tense form with a clear subject in the sentence, infinitive in brackets. Include inversion items (Morgen ___ ik …) where the -t rule matters.'}],
  [/scheidbare|separable/i, {id: 'separable', type: 'conjugate', how: 'Sentences in main clause, with a modal verb and in the perfect, so the learner must split or keep the separable verb. Gap(s) for the verb parts, infinitive in brackets.'}],
  // bijzin before inversie: "Bijzinnen en woordvolgorde" is about subordinate clauses
  [/bijzin|voegwoord|subordinate|conjunction/i, {id: 'subclause', type: 'make_sentence', how: 'Prompt format: "Sentence A. + Sentence B. (conjunction)". Two short related sentences and a conjunction (omdat, dat, als, terwijl, …); the learner combines them into one sentence with the verb at the END of the subordinate clause. Accept main clause first or subordinate clause first.'}],
  // v102: word order with clickable word tiles instead of retyping a sentence
  [/inversie|zinsbouw|woordvolgorde|word_order|inversion|plaats 2|plek 2|hoofdzin|vraagzin|\b(ordem|orden|ordre)\b|wortstellung/i, {id: 'word_order', type: 'order', how: 'type order. Prompt = ALL words of one natural sentence, scrambled, separated by " / ", without punctuation (e.g. "ik / morgen / naar / ga / Utrecht"). The sentence starts with a time/place word or question word so the word-order rule of the topic is practised (e.g. verb in second position, adverb or pronoun position, question word). answer = the most natural order that practises the rule; accept = EVERY other correct and natural order of exactly the same words (a correct order is never marked wrong). explanation = the word-order rule.'}],
  [/lidwoord|de\/het|article|gender/i, {id: 'articles', type: 'fill_in', how: 'Natural sentences with one gap for de or het ONLY (never een) before a noun the learner knows, in a context that makes the noun definite (already mentioned, deze/die situation, a unique thing), so een is impossible. The noun is visible; the answer is only de or het.'}],
  [/adjectief|bijvoeglijk|buigings|adjective/i, {id: 'adjective', type: 'fill_in', how: 'Sentences with a noun phrase where the adjective is given in brackets in its base form and the learner writes the correct form (with or without -e). Include een + het-word cases.'}],
  [/meervoud|plural/i, {id: 'plural', type: 'fill_in', how: 'A sentence that clearly needs a plural (twee, veel, alle …) with a gap; the singular noun in brackets.'}],
  [/ontkenning|niet en geen|negation/i, {id: 'negation', type: 'make_sentence', how: 'Positive sentences the learner makes negative with niet or geen in the right place. Accept every correct position.'}],
  [/modale|modal/i, {id: 'modal', type: 'make_sentence', how: 'A situation (rules, wishes, abilities) and a modal verb; the learner writes one sentence with the modal in second position and the infinitive at the end.'}],
  [/comparatief|superlatief|comparison/i, {id: 'comparison', type: 'fill_in', how: 'Two or three things are compared in context (prices, ages, distances). Gap for the comparative or superlative; the base adjective in brackets.'}],
  [/\ber\b/i, {id: 'er', type: 'fill_in', how: 'Short natural sentences where er is needed (er is, er + number, er + preposition) with the gap where er belongs; context makes its function clear.'}],
  [/passief|passive/i, {id: 'passive', type: 'make_sentence', how: 'Active sentences the learner rewrites in the passive with worden/zijn; the tense of the active sentence decides. Accept with or without door + agent.'}],
  [/relatieve|betrekkelijk|relative/i, {id: 'relative', type: 'fill_in', how: 'Sentences with a gap for die, dat, wie or waar + preposition; the noun it refers to is clear (de/het-word, person/thing).'}],
  [/voorzetsel|preposition/i, {id: 'prepositions', type: 'fill_in', how: 'Fixed combinations (wachten op, denken aan …) or place/time in natural sentences, one gap for the preposition.'}],
  [/reflexie|zich|reflexive/i, {id: 'reflexive', type: 'fill_in', how: 'Sentences with a reflexive verb and a gap for the reflexive pronoun (me, je, zich, ons); the subject is clear.'}],
  [/om … te|om\.\.\. te|te \+ infinitief|infinitive/i, {id: 'om_te', type: 'make_sentence', how: 'Give a goal in a few words; the learner writes one sentence with om … te + infinitive.'}],
];
const GENERIC: Template = {id: 'generic', type: 'fill_in', how: 'Natural everyday sentences that all practise the SAME point; one clear gap per sentence; the context makes the single correct answer unambiguous; the base form or a translation in brackets after the gap tells which word is meant.'};
/** Words never offered to the AI as "learner words" (slang/vulgar entries in a word bank make odd homework). */
export const AVOID_WORDS = /\b(gezeik|zeiken|kut\w*|klote\w*|shit|fuck\w*|godver\w*|kanker\w*|tering\w*|lul\w*|porra|caralho|merda|puta\w*)\b/i;
export function templateFor(topic: string | null | undefined): Template {
  for (const [re, t] of T) if (re.test(String(topic || ''))) return t;
  return GENERIC;
}

/** v102: natural language — shared by homework and the daily challenge. */
export const NATURAL_RULES = [
  'Write what a native speaker would really say in that situation: weigh meaning, context, register (neutral everyday language unless the topic asks otherwise), word frequency and the CEFR level. Prefer the most common words and constructions; never a correct but forced sentence with a vague cue (e.g. "Na semana passada, eu ___ a verdade": which past tense?).',
  'Every gap is exactly "___" (three underscores): never one underscore per letter, never first letters or the number of letters.',
  'Valid informal or regional forms are correct (pt: a gente, BP and PT-PT; nl: Flemish; es: vos/ustedes/vosotros; fr: on, spoken French without "ne"; de: Perfekt instead of Präteritum; en: contractions, UK/US): list them as accepted answers; style is never an error.',
  'Time and situation cues: use the natural equivalent in the target language (every day, always, yesterday, last week …).',
  // v108
  'Names of people stay exactly as they are (never translated or adapted). A gap for a subject pronoun or question word needs a cue that leaves one answer (e.g. the reply: "___ mora aqui? — A Ana." with the word class named), otherwise several words fit.',
  'A learner\'s own mistake is practised through its RULE in NEW sentences (other subject and situation; keep the verb or structure where the rule needs it: "Nós faz o jantar" → "Nós trabalhamos …", "Nós fazemos compras …"), never by copying the learner\'s sentence with one word changed.',
];
/** Quality rules every block must follow (sent once per block; short). */
export const QUALITY_RULES = [
  ...NATURAL_RULES,
  // v113 (owner feedback: every exercise was the same sentence)
  'Every item uses a DIFFERENT sentence, situation and words: never reuse or slightly vary a sentence of another item or of the lesson mistakes; a mistake from the lesson is a model for NEW sentences, not the sentence to repeat.',
  // v102 (owner feedback): "Hoje não colocaram ___ no quarto." → nobody can know "ar condicionado" is meant
  'fill_in / conjugate: the learner must be able to know WHICH word is meant: put the base form (infinitive, singular noun, base adjective) or, for a vocabulary gap, the translation in the interface language in brackets right after the gap — never the answer itself. Only an article, preposition + article contraction, relative or reflexive pronoun gap may go without brackets; a preposition or personal pronoun gap only when the block instruction names that word class.',
  'When one construction is practised (a tense, inversion, a preposition …) the instruction says exactly which one, so other correct constructions are not marked as mistakes; put every other correct answer that ALSO uses the construction in accept.',
  'conjugate: the infinitive in brackets after the gap and a clear subject; the instruction names the tense.',
  'order: prompt = all words of the answer, scrambled, separated by " / "; accept = every other natural word order.',
  'Every item practises the block\'s learning goal in a natural, everyday situation (no random or odd sentences, no random lists of words from the word list).',
  'The expected answer must follow unambiguously from the item; give enough context (time words, subject, situation) for the tense/construction.',
  // v94
  "The sentence must sound like something a native speaker would really say, and its context must make the target form the ONLY natural choice: use a clear time or situation cue that fits that tense (habitual present: \"normalmente\", \"todos os dias\", \"altijd\"; past: \"ontem\", \"na semana passada\", \"gisteren\"). Never use vague or odd cues (e.g. \"Hoje em dia, eu ___ a verdade\") where a native would expect another tense.",
  'Never put the answer (or the requested conjugated form) in the prompt or in brackets; brackets only hold the base form or a translation, never the answer.',
  'multiple_choice: EXACTLY FOUR options (separate strings, never several in one string), exactly one correct, all plausible, the same kind of word/form and different.',
  'Match the CEFR level: not too easy, not beyond the level.',
  'Open items: list several correct formulations in accept.',
  'Learner words are optional: use one ONLY where it fits the sentence naturally; never force words into a sentence; skip slang, vulgar or very informal words.',
  'The worked example shows the task itself (input → answer) and differs from the items; it is never trivial (input identical to the answer).',
  'Double-check every answer against the sentence (e.g. Dutch inversion: "Morgen werk jij" — no -t after jij/je when the verb comes first).',
  // v80 (learner feedback): two correct answers and hint/answer mismatches
  'Try every other option and every other natural word in the gap: if it also gives a correct sentence (e.g. "door/naar het park", "de/een appel"), add context that excludes it or put it in accept (multiple_choice: rewrite the item).',
  // v236 (owner: five wrong questions in one homework)
  'Read the whole sentence again with the answer filled in: it must be a correct sentence exactly as it stands. A verb of two words never goes in one gap when another word belongs between them ("Als ik tijd had, ___ ik naar huis" cannot be "zou gaan"; right is "zou ik naar huis gaan").',
  'multiple_choice between whole sentences: the other three are really WRONG. Never two correct sentences that differ only in tense, mood or modal verb ("Ik zou dat niet doen" / "Ik zal dat niet doen"), unless a situation in the prompt decides.',
  'The gap for a demonstrative (dit/dat, this/that, este/esse …) needs hier/daar or another pointer; otherwise the article is right as well.',
  'The explanation is about THIS answer and never contradicts it (not "an adjective gets -e" beside "een Engels boek": say why there is no -e here). correct_error: never a sentence where only a capital, comma or accent is wrong.',
  'A0/A1: no conditional (zou, would, seria …) or subjunctive, unless it is the given topic.',
  'An infinitive in brackets must be EXACTLY the verb whose form is the answer ("(gaan)" → "ga", never "(zijn)" → "ga").',
];
/** How demanding the language is per level — basic grammar at a high level is practised in richer sentences. */
export function levelStyle(level: string): string {
  const l = String(level || '').toUpperCase();
  return l === 'A0' || l === 'A1' ? 'A1: short simple sentences (5-9 words), high-frequency everyday words, concrete situations.'
    : l === 'A2' ? 'A2: simple sentences with common time/place words and short combinations (en, maar, want), everyday topics.'
    : l === 'B1' ? 'B1: sentences of 10-16 words with subordinate clauses, opinions, plans and experiences, work and society topics.'
    : l === 'B2' ? 'B2: longer complex sentences, several clauses, abstract topics (work, news, society), precise vocabulary; even basic grammar is practised in demanding sentences, never in A1-style sentences.'
    : 'C1+: complex, nuanced sentences, formal and informal register, abstract topics.';
}

/** Programmatic quality check of one item (cheap, before any AI review). Returns a reason or '' when fine. */
export function itemProblem(it: {type: string; prompt: string; options: string[]; answer: string; accept?: string[]; explanation?: string}, opts: {open?: boolean; lang?: string; instruction?: string; own?: string[]; /** v236 */ level?: string; topic?: string} = {}): string {
  const p = String(it.prompt || ''), a = String(it.answer || '').trim(), low = (x: string) => x.toLowerCase().replace(/\s+/g, ' ').trim();
  if (p.trim().length < 3 || !a) return 'leeg';
  // v108: the learner's own sentence with a word changed is not a new context (also for open items)
  if (it.type !== 'reading' && it.type !== 'write' && tooClose(p, opts.own || [])) return 'te dicht bij de eigen zin van de leerling';
  if (opts.open || it.type === 'write' || it.type === 'reading' || it.type === 'make_sentence') return '';
  // v108: a correction item whose sentence is already correct
  if (it.type === 'correct_error' && [a, ...(it.accept || [])].some(x => !!normAnswer(x) && normAnswer(x) === normAnswer(p))) return 'de zin is al correct';
  const brackets = [...p.matchAll(/\(([^)]{1,80})\)/g)].map(m => low(m[1]));
  if (brackets.some(b => b === low(a) || (a.includes(' ') && b.includes(low(a))))) return 'antwoord staat tussen haakjes';
  if (it.type === 'fill_in' || it.type === 'conjugate') {
    if (!/_{2,}|…/.test(p)) return 'geen invulplek';
    const visible = low(p.replace(/\([^)]*\)/g, '').replace(/_{2,}|…/g, ' '));
    if (a.length > 3 && visible.split(/[^\p{L}']+/u).includes(low(a))) return 'antwoord staat al in de zin';
  }
  if (it.type === 'order') {
    // v102: word tiles — the tiles are exactly the words of the answer and of every accepted order
    if (promptTiles(p).length < 3) return 'te weinig woorden';
    if (!sameWords(promptTiles(p).join(' '), a) || (it.accept || []).some(x => !sameWords(promptTiles(p).join(' '), x))) return 'woorden passen niet bij het antwoord';
  }
  if ((it.type === 'fill_in' || it.type === 'conjugate') && gapCount(p) !== 1) return 'niet precies één invulplek';
  if (it.type === 'fill_in' || it.type === 'conjugate' || it.type === 'multiple_choice') {
    // v102: deterministic ambiguity checks (open gap without base form/translation, gap shows the length …)
    const why = ambiguityIssue({kind: it.type === 'multiple_choice' ? 'mc' : 'fill', prompt: p, answer: a, options: it.type === 'multiple_choice' ? it.options : [], instruction: opts.instruction}, opts.lang || '');
    if (why === 'ambiguous gap: no cue (base form, translation or word bank)') return 'onduidelijke invulplek: geen grondvorm of vertaling tussen haakjes';
    if (why === 'gap reveals the answer length') return 'invulplek verraadt de lengte van het antwoord';
    if (why === 'ambiguous gap: subject or question word') return 'onduidelijke invulplek: meerdere voornaamwoorden of vraagwoorden passen';
  }
  if (it.type === 'multiple_choice') {
    const o = it.options.map(low);
    if (o.length !== 4 || o.some(x => !x)) return 'niet precies vier opties'; // v77: four separate answer fields
    if (o.some(x => / \/ | \| /.test(x))) return 'meerdere opties in één veld';
    if (new Set(o).size !== o.length) return 'dubbele opties';
    if (o.filter(x => x === low(a)).length !== 1) return 'antwoord niet precies één keer tussen de opties';
  }
  return unfair(it, opts.lang || '', opts); // v236: two right answers, an answer that breaks the sentence, too hard, a contradicting explanation
}
