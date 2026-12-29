// v192 (owner): the word exercises are also built on the mistakes the learner made in the recorded lesson. Only certain
// mistakes from a report the teacher published, without the ones the teacher rejected. No AI: the mistakes only decide which
// chosen grammar comes back more often and which word goes first; the sentence of the learner never goes to the writer.
// Grammar the teacher did not choose is shown to the teacher, never practised by itself.
import type {SupabaseClient} from '@supabase/supabase-js';
import {errorsOf, type ErrorItem} from '../analysis/core.ts';
import {normAnswer} from '../answers.ts';
import {diffSpan, notAnError} from '../exercise.ts';
import {mistakeFocus, NOT_GRAMMAR, termKeys} from '../grammarFocus.ts';
import {posOf} from '../vocab/forms.ts';
import {verbOf, type Word} from './plan.ts';
import {FIXED_LANGS} from './langs.ts';
import {cutFr, topicOfFr} from './mistakesFr.ts';
import {allForms} from './ptverb.ts';
import {TOPICS, type TopicCode} from './topics.ts';

type Err = Pick<ErrorItem, 'id' | 'original' | 'corrected' | 'category' | 'category_key' | 'repeats'>;
export type LessonMistake = Err & {lesson_date: string};
export type Focus = {topic: TopicCode; /** how often it was said */ count: number; last: string; original: string; corrected: string; /** words of the learner's list the mistake was made with */ words: string[]; /** the right sentences, for the fixed sentence with the same words */ said: string[]};

const BY_KEY: Record<string, TopicCode> = {articles: 'nl-article', gender: 'nl-article', inversion: 'nl-inversion', subordinate_clause: 'nl-subclause', auxiliary: 'nl-aux', participle: 'nl-participle', perfect: 'nl-participle', past_tense: 'nl-past',
  present_tense: 'nl-present', conjugation: 'nl-present', separable_verbs: 'nl-separable', modal_verbs: 'nl-modal', negation: 'nl-negation', adjectives: 'nl-adjective',
  plural: 'nl-plural', prepositions: 'nl-preposition', comparison: 'nl-comparison', demonstratives: 'nl-demonstrative', pronouns: 'nl-pronoun', possessives: 'nl-pronoun', object_pronouns: 'nl-pronoun', reflexive: 'nl-reflexive', connectors: 'nl-conjunction', relative_clause: 'nl-relative',
  infinitive: 'nl-infinitive', questions: 'nl-question', imperative: 'nl-imperative', conditional: 'nl-conditional', pluperfect: 'nl-pluperfect', passive: 'nl-passive', er: 'nl-er',
  diminutive: 'nl-diminutive', future: 'nl-going', reported_speech: 'nl-indirect', indefinites: 'nl-indefinite', reference: 'nl-reference', word_formation: 'nl-wordform', nominalisation: 'nl-nominal', particles: 'nl-particle', agreement: 'nl-agreement'};
/** v197: the same for Brazilian Portuguese; the tense comes from the right sentence when the name of the category is wide. */
const BY_KEY_PT: Record<string, TopicCode> = {articles: 'pt-article', gender: 'pt-article', ser_estar: 'pt-serestar', present_tense: 'pt-present', conjugation: 'pt-present', irregular_verbs: 'pt-irregular', plural: 'pt-plural', adjectives: 'pt-adjective', agreement: 'pt-adjective',
  contractions: 'pt-contraction', possessives: 'pt-possessive', demonstratives: 'pt-demonstrative', questions: 'pt-question', negation: 'pt-negation', indefinites: 'pt-negation', future: 'pt-future', gerund: 'pt-gerund', past_tense: 'pt-pastchoice', reflexive: 'pt-reflexive', comparison: 'pt-comparison',
  object_pronouns: 'pt-object', pronouns: 'pt-object', imperative: 'pt-imperative', por_para: 'pt-porpara', connectors: 'pt-conjunction', conjunctions: 'pt-conjunction', subjunctive: 'pt-subjunctive', conditional: 'pt-conditional', relative_clause: 'pt-relative', relative_pronoun: 'pt-relative',
  passive: 'pt-passive', pluperfect: 'pt-pluperfect', infinitive: 'pt-personalinf', regencia: 'pt-verbprep', prepositions: 'pt-verbprep', crase: 'pt-crase'};
const CONTRACTED = /^(d[oa]s?|n[oa]s?|a[oà]s?|ao|aos|à|às|pel[oa]s?|n?d?ess[ea]s?|n?um|n?uma)$/;
const NAMED_PT: [RegExp, TopicCode][] = [[/diminutiv|verkleinwoord/, 'pt-diminutive'], [/superlativ|overtreffende/, 'pt-superlative'], [/\bsaber\b.*\bconhecer\b/, 'pt-know'], [/\ba gente\b/, 'pt-pronoun'], [/discurso indireto|indirecte rede/, 'pt-reported'], [/colocação pronominal/, 'pt-clitic'],
  [/futuro do presente/, 'pt-futuresimple'], [/verbos? moda(l|is)/, 'pt-modal'], [/perfeito composto/, 'pt-perfcomp'], [/\bmuito\b.*\bmuitos?\b/, 'pt-much'], [/\bbem\b.*\bbom\b|\bbom\b.*\bbem\b/, 'pt-adverb'], [/^horas$|dizer as horas/, 'pt-time']];
function topicOfPt(e: Pick<Err, 'original' | 'corrected' | 'category' | 'category_key'>): TopicCode | null {
  if (NOT_GRAMMAR.has(e.category_key)) return null;
  const c = String(e.category || '').toLowerCase(), to = diffSpan(e.original, e.corrected).to.split(' ').filter(Boolean), was = diffSpan(e.original, e.corrected).from.split(' ').filter(Boolean);
  if (/ser\s*(e|en|x|×|\/|ou|of|vs\.?)\s*estar/.test(c)) return 'pt-serestar'; if (/\bcrase\b/.test(c)) return 'pt-crase'; if (/\bpor\b.*\bpara\b/.test(c)) return 'pt-porpara'; if (/contraç|samentrekking/.test(c)) return 'pt-contraction';
  // v206: only names that can mean one topic
  for (const [name, topic] of NAMED_PT) if (name.test(c)) return topic;
  if (/futuro do subjuntivo/.test(c)) return 'pt-futuresubj'; if (/imperfeito do subjuntivo/.test(c)) return 'pt-imperfectsubj'; if (/subjuntivo|subjunctive/.test(c)) return 'pt-subjunctive';
  if (/imperfeito/.test(c) && !/perfeito\s*(x|×|e|of|ou|versus|vs)/.test(c)) return 'pt-imperfect'; if (/perfeito/.test(c) && !/imperfeito|mais-que/.test(c)) return 'pt-perfect'; if (/gerúndio|gerund/.test(c)) return 'pt-gerund';
  if (e.category_key === 'prepositions') return [...to, ...was].some(x => /^(por|pel[oa]s?)$/.test(x)) && [...to, ...was].some(x => /^(para|pra|pro)$/.test(x)) ? 'pt-porpara' : to.length === 1 && CONTRACTED.test(to[0]) ? 'pt-contraction' : 'pt-verbprep';
  for (const k of [e.category_key, ...termKeys(c)]) if (BY_KEY_PT[k]) return BY_KEY_PT[k];
  return null;
}
/** v199: English. The names of the categories are wide ("Verb tenses", "Prepositions"), so the right sentence tells which rule it was. */
const BY_KEY_EN: Record<string, TopicCode> = {articles: 'en-article', plural: 'en-plural', possessives: 'en-possessive', demonstratives: 'en-demonstrative', agreement: 'en-present', present_tense: 'en-present', conjugation: 'en-present', past_tense: 'en-past', participle: 'en-perfect', perfect: 'en-perfect', pluperfect: 'en-pastperfect', future: 'en-future',
  comparison: 'en-comparison', adjectives: 'en-adverb', modal_verbs: 'en-obligation', infinitive: 'en-geruinf', relative_clause: 'en-relative', connectors: 'en-connector', conjunctions: 'en-connector', questions: 'en-ask', negation: 'en-dont', object_pronouns: 'en-objectpron', pronouns: 'en-objectpron', reflexive: 'en-objectpron', passive: 'en-passive', reported_speech: 'en-reported',
  conditional: 'en-secondcond', indefinites: 'en-indefinite', word_formation: 'en-wordform', inversion: 'en-inversion', subjunctive: 'en-subjunctive', separable_verbs: 'en-phrasal', collocations: 'en-collocation'};
function topicOfEn(e: Pick<Err, 'original' | 'corrected' | 'category' | 'category_key'>): TopicCode | null {
  if (NOT_GRAMMAR.has(e.category_key)) return null;
  const c = String(e.category || '').toLowerCase(), s = normAnswer(e.corrected), d = diffSpan(e.original, e.corrected), to = d.to.split(' ').filter(Boolean), was = d.from.split(' ').filter(Boolean), only = (re: RegExp) => [...to, ...was].length > 0 && [...to, ...was].every(x => re.test(x));
  if (/phrasal/.test(c)) return 'en-phrasal'; if (/third conditional|mixed conditional/.test(c)) return 'en-thirdcond'; if (/second conditional/.test(c)) return 'en-secondcond'; if (/first conditional|zero conditional/.test(c)) return 'en-firstcond'; if (/question tag/.test(c)) return 'en-tags'; if (/indirect question|indirecte vra/.test(c)) return 'en-indirect'; if (/used to/.test(c)) return 'en-usedto';
  if (/there (is|are)/.test(c)) return 'en-thereis'; if (/gerund|infinitiv|infinitief|verb pattern/.test(c)) return 'en-geruinf'; if (/quantifier|countab|much|telba/.test(c)) return 'en-howmuch'; if (/frequency|frequentie/.test(c)) return 'en-frequency'; if (/adverb|bijwoord/.test(c)) return 'en-adverb';
  if (/past perfect/.test(c)) return 'en-pastperfect'; if (/present perfect.*(past simple|simple past)|(past simple|simple past).*present perfect/.test(c)) return 'en-perfectpast'; if (/present perfect continuous/.test(c)) return 'en-perfectcont'; if (/past continuous/.test(c)) return 'en-pastcont'; if (/simple.*continuous|continuous.*simple/.test(c)) return 'en-simplecont'; if (/present continuous/.test(c)) return 'en-continuous';
  if (only(/^(for|since|ago|yet|already)$/)) return 'en-forsince'; if (only(/^(much|many|some|any|few|little)$/)) return 'en-howmuch';
  if (e.category_key === 'prepositions') return only(/^(in|on|at)$/) ? 'en-placetime' : 'en-verbprep';
  if (/^(present_tense|conjugation|agreement|negation|questions|auxiliary)$/.test(e.category_key)) { if (to.some(x => /^(am|is|are|isn't|aren't)$/.test(x))) return 'en-be'; if (to.some(x => /^(don't|doesn't)$/.test(x))) return 'en-dont'; if (to.some(x => /^(do|does)$/.test(x))) return 'en-ask'; }
  if (/^(past_tense|negation|questions|auxiliary)$/.test(e.category_key) && /\b(did|didn't)\b/.test(s)) return 'en-didnt'; if (/^(past_tense|participle|perfect)$/.test(e.category_key) && to.some(x => /^(have|has|haven't|hasn't)$/.test(x))) return 'en-perfect';
  for (const k of [e.category_key, ...termKeys(c)]) if (BY_KEY_EN[k]) return BY_KEY_EN[k];
  return null;
}
/** Conjunctions that send the verb to the end; "als", "of" and "toen" too, but only after the beginning of the sentence. */
const SUB = /(^| )(omdat|dat|terwijl|hoewel|zodat|voordat|nadat|totdat|doordat|wanneer|als|of|toen) /;
const SUBJECT = /^(ik|jij|je|u|hij|zij|ze|wij|we|jullie|het|dit|dat|de|een|mijn|jouw|zijn|haar|ons|onze|hun|en|maar|want|dus|of|wie|wat|waar|wanneer|hoe|waarom|welke?)$/;
/** The topic of the exercises that practises this mistake; null = not one of them (pronunciation, spelling …). */
export function topicOf(e: Pick<Err, 'original' | 'corrected' | 'category' | 'category_key'>, lang = 'nl'): TopicCode | null {
  if (lang === 'fr') return topicOfFr({...e, category: (e as {rule?: string}).rule || e.category});   // v217
  if (lang === 'pt') return topicOfPt(e); if (lang === 'en') return topicOfEn(e);
  if (NOT_GRAMMAR.has(e.category_key)) return null;
  const c = String(e.category || '').toLowerCase(), terms = termKeys(c);
  if (/moda(al|le)/.test(c)) return 'nl-modal';
  if (/scheidba/.test(c)) return 'nl-separable';
  if (terms.includes('comparison')) return 'nl-comparison'; if (/(^|[^n])voltooid verleden|plusquamperfectum/.test(c)) return 'nl-pluperfect'; if (terms.includes('relative_clause')) return 'nl-relative';   // "onvoltooid verleden tijd" is the ordinary past
  if (e.category_key === 'past_tense' && /voltooid|perfect/.test(c) && !/onvoltooid|imperfect/.test(c)) return 'nl-participle';
  // "word order" is a wide name: the right sentence tells which rule it was, and otherwise it is left out
  if (e.category_key === 'word_order' || e.category_key === 'sentence_structure') {
    const s = normAnswer(e.corrected), bag = (x: string) => normAnswer(x).split(' ').sort().join(' ');
    if (bag(e.original) !== bag(e.corrected)) return null;
    return SUB.test(s) ? 'nl-subclause' : SUBJECT.test(s.split(' ')[0]) ? null : 'nl-inversion';
  }
  for (const k of [e.category_key, ...terms]) if (BY_KEY[k]) return BY_KEY[k];
  return null;
}
const bare = (s: string) => normAnswer(s).replace(/^(de|het|een) /, '');
/** The words of the list the mistake was made with: "de huis" → huis, "ik loopte" → lopen. Word order has no word of its own. */
export function wordsIn(e: Pick<Err, 'original' | 'corrected'>, topic: TopicCode, words: Word[]): string[] {
  if (topic === 'nl-inversion' || topic === 'nl-subclause' || topic === 'nl-negation') return [];
  if (topic.startsWith('pt-')) { const said = new Set(normAnswer(e.corrected).split(' ')), first = (s: string) => normAnswer(s).replace(/^(o|a|os|as|um|uma) /, '');
    return words.filter(w => { const t = first(w.term); return said.has(t) || /^\p{L}+[aei]r$/u.test(t) && allForms(t).some(f => said.has(f)); }).map(w => w.id); }
  const L = FIXED_LANGS[topic.slice(0, 2)]; if (L) { const said = ` ${L.lang === 'fr' ? cutFr(e.corrected).join(' ') : normAnswer(e.corrected)} `; return words.filter(w => { const t = normAnswer(w.term).replace(L.small, ''); return !!t && [t, ...(/ /.test(t) ? [] : L.forms(t))].some(f => said.includes(` ${f} `)); }).map(w => w.id); }   // v199
  const d = diffSpan(e.original, e.corrected), all = normAnswer(e.corrected).split(' ').filter(Boolean), changed = d.to.split(' ').filter(Boolean);
  if (topic === 'nl-article') {
    const nouns = words.filter(w => posOf(w.grammar, w.pos) === 'noun');
    for (const x of all.slice(d.at, d.at + 4)) { const hit = nouns.filter(w => bare(w.term) === x); if (hit.length) return hit.map(w => w.id); }   // the first noun after the article
    return [];
  }
  const look = new Set(topic === 'nl-aux' || topic === 'nl-separable' || topic === 'nl-modal' ? all : changed);
  return words.filter(w => {
    if (topic === 'nl-adjective') return posOf(w.grammar, w.pos) === 'adjective' && [w.term, w.grammar?.inflected].some(f => f && look.has(normAnswer(f)));
    const v = verbOf(w); if (!v || topic === 'nl-separable' && !v.part) return false;
    const has = (f: string[] | null) => !!f?.length && f.every(p => look.has(normAnswer(p)));
    return topic === 'nl-aux' || topic === 'nl-participle' ? !!v.participle && look.has(normAnswer(v.participle)) : [...v.present, v.pastSg, v.pastPl, [v.inf], [v.participle]].some(f => has(f?.[0] ? f : null));
  }).map(w => w.id);
}
/** One mistake within two months counts; an older one only when it was made more often, a mastered rule hardly. */
const ENOUGH = 0.25;
/** The rules the learner makes mistakes with, most important (often and lately) first. `status` = the AI memory per category. */
export function lessonFocus(errs: LessonMistake[], words: Word[], day: string, status: Map<string, string> = new Map(), lang = 'nl'): Focus[] {
  const ready = new Set(TOPICS.filter(t => t.ready).map(t => t.code)), mine = errs.flatMap(e => { const topic = topicOf(e, lang); return topic && ready.has(topic) ? [{...e, was: e.category_key, category_key: topic as string}] : []; }), st = new Map<string, string>();
  for (const k of new Set(mine.map(e => e.category_key))) { const l = [...new Set(mine.filter(e => e.category_key === k).map(e => status.get(e.was) || ''))]; st.set(k, l.includes('review') ? 'review' : l.every(x => x === 'mastered') ? 'mastered' : ''); }
  return mistakeFocus(mine, day, st).filter(f => f.score >= ENOUGH).map(f => { const items = f.items.slice().sort((a, b) => b.lesson_date.localeCompare(a.lesson_date) || (b.repeats || 1) - (a.repeats || 1)), topic = f.key as TopicCode;
    return {topic, count: f.count, last: f.last, original: items[0].original, corrected: items[0].corrected, words: [...new Set(items.flatMap(e => wordsIn(e, topic, words)))], said: items.map(e => e.corrected)}; });
}
/** What may be used of the published reports. */
export const keptMistakes = (reports: {lesson_date: string; final: unknown}[], lang: string): LessonMistake[] => reports.flatMap(r => errorsOf(r.final as Parameters<typeof errorsOf>[0])
  .filter(e => e.status !== 'rejected' && !e.later && e.certainty === 'certain' && e.kind === 'error' && e.original && e.corrected && !notAnError(e.original, e.corrected, lang)).map(e => ({...e, lesson_date: r.lesson_date})));
/** The same for teacher and learner: both may read the published reports. Without them the exercises work as before. */
export async function loadFocus(db: SupabaseClient, studentId: string, words: Word[], lang: string, day: string): Promise<Focus[]> {
  try {
    const [r, m] = await Promise.all([db.rpc('student_lesson_summaries', {sid: studentId}), db.rpc('memory_focus', {sid: studentId})]); if (r.error) return [];
    return lessonFocus(keptMistakes(((r.data || []) as {lesson_date: string; final: unknown}[]).slice(0, 20), lang), words, day, new Map(((m.error ? [] : m.data || []) as {key: string; status: string}[]).map(x => [x.key, x.status])), lang);
  } catch { return []; }
}
