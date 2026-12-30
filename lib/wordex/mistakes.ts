// v192 (owner): the word exercises are also built on the mistakes the learner made in the recorded lesson. Only certain
// mistakes from a report the teacher published, without the ones the teacher rejected. No AI: the mistakes only decide which
// chosen grammar comes back more often and which word goes first; the sentence of the learner never goes to the writer.
// Grammar the teacher did not choose is shown to the teacher, never practised by itself.
import type {SupabaseClient} from '@supabase/supabase-js';
import {errorsOf, type ErrorItem} from '../analysis/core.ts';
import {normAnswer} from '../answers.ts';
import {diffSpan, notAnError, sameWords} from '../exercise.ts';
import {needsLesson} from '../guess.ts';
import {misheard} from '../misheard.ts';
import {oddSentence} from '../oddSentence.ts';
import {mistakeFocus, NOT_GRAMMAR, termKeys} from '../grammarFocus.ts';
import {posOf} from '../vocab/forms.ts';
import {verbOf, type Word} from './plan.ts';
import {FIXED_LANGS} from './langs.ts';
import {topicOfDe} from './mistakesDe.ts';
import {cutFr, topicOfFr} from './mistakesFr.ts';
import {allForms, ODD_PRESENT} from './ptverb.ts';
import {TOPICS, type TopicCode} from './topics.ts';

type Err = Pick<ErrorItem, 'id' | 'original' | 'corrected' | 'category' | 'category_key' | 'repeats' | 'rule'>;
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
/** v218: other names for the form of the verb in the present. */
const VERB_NAME = /persoonsvorm|werkwoords?vorm|verb form|concordância|onregelmatige? werkwoord|irregular|(^|\s)(ik|jij|hij|zij|wij)-vorm|vorm van het werkwoord|congruentie|onderwerp en (werkwoord|persoonsvorm)|have\/has|has\/have/;
const CONTRACTED = /^(d[oa]s?|n[oa]s?|a[oà]s?|ao|aos|à|às|pel[oa]s?|n?d?ess[ea]s?|n?um|n?uma)$/;
const NAMED_PT: [RegExp, TopicCode][] = [[/diminutiv|verkleinwoord/, 'pt-diminutive'], [/superlativ|overtreffende/, 'pt-superlative'], [/\bsaber\b.*\bconhecer\b/, 'pt-know'], [/\ba gente\b/, 'pt-pronoun'], [/discurso indireto|indirecte rede/, 'pt-reported'], [/colocação pronominal/, 'pt-clitic'],
  [/futuro do presente/, 'pt-futuresimple'], [/verbos? moda(l|is)/, 'pt-modal'], [/perfeito composto/, 'pt-perfcomp'], [/\bmuito\b.*\bmuitos?\b/, 'pt-much'], [/\bbem\b.*\bbom\b|\bbom\b.*\bbem\b/, 'pt-adverb'], [/^horas$|dizer as horas/, 'pt-time']];
/** falava, comia, era, tinha: the imperfeito; everything else in the past is the perfeito. */
const IMPERFECT = /(ava|avas|ávamos|avam|ia|íamos|iam|inha|ínhamos|inham)$|^(era|éramos|eram)$/;
function topicOfPt(e: Pick<Err, 'original' | 'corrected' | 'category' | 'category_key'>): TopicCode | null {
  if (NOT_GRAMMAR.has(e.category_key)) return null;
  const c = String(e.category || '').toLowerCase(), to = diffSpan(e.original, e.corrected).to.split(' ').filter(Boolean), was = diffSpan(e.original, e.corrected).from.split(' ').filter(Boolean);
  const has = (re: RegExp) => to.some(x => re.test(x)), only = (re: RegExp) => [...to, ...was].length > 0 && [...to, ...was].every(x => re.test(x));
  if (/ser\s*(e|en|x|×|\/|ou|of|vs\.?|versus)\s*estar/.test(c)) return 'pt-serestar'; if (/\bcrase\b/.test(c)) return 'pt-crase'; if (/\bpor\b.*\bpara\b/.test(c)) return 'pt-porpara'; if (/contra[cç]|samentrekking/.test(c) || /(^| )(em|de|a|por) (o|a|os|as)( |$)/.test(was.join(' ')) && has(CONTRACTED)) return 'pt-contraction';
  // v218: the words that changed say more than a wide name
  if (only(/^(meus?|minhas?|teus?|tuas?|seus?|suas?|nossos?|nossas?)$/)) return 'pt-possessive'; if (only(/^(muit|pouc)[oa]s?$/)) return 'pt-much'; if (/vergelijk|compara/.test(c)) return 'pt-comparison'; if (/reg[eê]ncia/.test(c)) return 'pt-verbprep'; if (/betrekkelijk|relativ/.test(c) && !/superlativ/.test(c)) return 'pt-relative'; if (/bezittelijk|possessiv/.test(c)) return 'pt-possessive'; if (/aanwijzend|demonstrativ/.test(c)) return 'pt-demonstrative';
  if (/bijvoeglijk|adjetiv|adjectiv|concordância nominal/.test(c)) return 'pt-adjective'; if (/onbepaald|indefinid/.test(c)) return 'pt-negation'; if (/futuro do pretérito|condicional|conditional/.test(c)) return 'pt-conditional';
  if (/getal|enkelvoud/.test(c)) return 'pt-plural';
  if (e.category_key === 'pronouns' && to.some(x => /^(eu|você|vocês|ele|ela|eles|elas|nós)$/.test(x))) return 'pt-pronoun'; if (/passado/.test(c)) return [...to, ...was].some(x => IMPERFECT.test(x)) ? 'pt-pastchoice' : 'pt-perfect';
  // v206: only names that can mean one topic
  for (const [name, topic] of NAMED_PT) if (name.test(c)) return topic;
  if (/futuro do subjuntivo/.test(c)) return 'pt-futuresubj'; if (/imperfeito do subjuntivo/.test(c)) return 'pt-imperfectsubj'; if (/subjun[tc]|conjun[ct]tief/.test(c)) return 'pt-subjunctive';
  if (/imperfeito/.test(c) && !/perfeito\s*(x|×|e|of|ou|versus|vs)/.test(c)) return 'pt-imperfect'; if (/perfeito/.test(c) && !/imperfeito|mais-que/.test(c)) return 'pt-perfect'; if (/gerúndio|gerund/.test(c)) return 'pt-gerund'; if (/toekom|futuro (próximo|imediato)/.test(c)) return 'pt-future';
  if (e.category_key === 'participle') return /(^| )(sou|é|são|era|eram|foi|foram|ser|será|serão|sido) /.test(` ${normAnswer(e.corrected)} `) ? 'pt-passive' : 'pt-pluperfect';
  if (/^(present_tense|conjugation)$/.test(e.category_key) && to.some(x => ODD_PRESENT.has(x))) return 'pt-irregular';
  if (e.category_key === 'past_tense' && to.length && !/imperf/.test(c) && ![...to, ...was].some(x => IMPERFECT.test(x))) return 'pt-perfect';
  if (e.category_key === 'prepositions') return [...to, ...was].some(x => /^(por|pel[oa]s?)$/.test(x)) && [...to, ...was].some(x => /^(para|pra|pro)$/.test(x)) ? 'pt-porpara' : to.length === 1 && CONTRACTED.test(to[0]) ? 'pt-contraction' : 'pt-verbprep';
  for (const k of [e.category_key, ...termKeys(c)]) if (BY_KEY_PT[k]) return BY_KEY_PT[k];
  if (VERB_NAME.test(c)) return to.some(x => ODD_PRESENT.has(x)) ? 'pt-irregular' : 'pt-present';
  return null;
}
const FOR_TIME = /\bfor (\S+ ){1,3}(seconds?|minutes?|hours?|days?|weeks?|months?|years?|ages)\b|\bfor (long|ages)\b/;
/** v218: the name of the mistake says nothing we know. Then only changes that can mean one rule: everything else stays without a topic. */
function byWords(e: Pick<Err, 'original' | 'corrected'>, lang: string): TopicCode | null {
  const a = normAnswer(e.original), b = normAnswer(e.corrected), d = diffSpan(a, b), was = d.from.split(' ').filter(Boolean), to = d.to.split(' ').filter(Boolean), all = [...was, ...to], ask = /\?\s*$/.test(e.corrected);
  if (!all.length) return null;
  const only = (re: RegExp) => all.every(x => re.test(x)), one = was.length === 1 && to.length === 1;
  if (lang === 'nl') {
    if (only(/^(deze|dit|die|dat)$/)) return 'nl-demonstrative'; if (only(/^(de|het)$/)) return 'nl-article'; if (only(/^(niet|geen)$/)) return 'nl-negation'; if (one && only(/^(als|dan)$/) && /(er|meer|minder|beter|liever) dan\b/.test(b)) return 'nl-comparison';
    if (one && (was[0] + 'e' === to[0] || to[0] + 'e' === was[0]) && /^(de|het|een|deze|dit|die|dat|mijn|jouw|geen)$/.test(b.split(' ')[d.at - 1] || '') && b.split(' ').length > d.at + 1) return 'nl-adjective';
    if (sameWords(a, b)) return SUB.test(b) ? 'nl-subclause' : SUBJECT.test(b.split(' ')[0]) ? null : 'nl-inversion';
  }
  if (lang === 'pt') {
    if (only(/^(o|a|os|as|um|uma)$/)) return 'pt-article'; if (only(/^(sou|é|somos|são|estou|está|estamos|estão)$/)) return /^(s|é)/.test(was[0]) === /^(s|é)/.test(to[0]) ? 'pt-irregular' : 'pt-serestar'; if (/\b(mais|menos)\b.*\bdo que\b/.test(b) && !/\bdo que\b/.test(a)) return 'pt-comparison';
    if (/^(ontem|anteontem)\b|(ei|ou|aram|eram|iram)$/.test(to.join(' ')) && one && !IMPERFECT.test(to[0]) && !/^(sou|vou|estou|dou)$/.test(to[0])) return 'pt-perfect';
  }
  if (lang === 'en') {
    if (only(/^(was|were)$/)) return 'en-past'; if (only(/^(an?|the)$/)) return 'en-article'; if (only(/^(less|fewer|much|many)$/)) return 'en-howmuch'; if (ask && to.some(x => /^did$/.test(x))) return 'en-didnt'; if (ask && to.some(x => /^(do|does)$/.test(x)) && !was.some(x => /^(do|does)$/.test(x))) return 'en-ask';
    if (was.some(x => /^(have|has)$/.test(x)) && !/\b(have|has|had)\b/.test(b) && /\b(yesterday|ago|last (week|month|year|night)|in (19|20)\d\d)\b/.test(b)) return 'en-perfectpast'; if (to.some(x => /^didn't$/.test(x))) return 'en-didnt'; if (to.some(x => /^(don't|doesn't)$/.test(x))) return 'en-dont';
  }
  return null;
}
/** v199: English. The names of the categories are wide ("Verb tenses", "Prepositions"), so the right sentence tells which rule it was. */
const BY_KEY_EN: Record<string, TopicCode> = {articles: 'en-article', plural: 'en-plural', possessives: 'en-possessive', demonstratives: 'en-demonstrative', agreement: 'en-present', present_tense: 'en-present', conjugation: 'en-present', past_tense: 'en-past', participle: 'en-perfect', perfect: 'en-perfect', pluperfect: 'en-pastperfect', future: 'en-future',
  comparison: 'en-comparison', adjectives: 'en-adverb', modal_verbs: 'en-obligation', infinitive: 'en-geruinf', relative_clause: 'en-relative', connectors: 'en-connector', conjunctions: 'en-connector', questions: 'en-ask', negation: 'en-dont', object_pronouns: 'en-objectpron', pronouns: 'en-objectpron', reflexive: 'en-objectpron', passive: 'en-passive', reported_speech: 'en-reported',
  conditional: 'en-secondcond', indefinites: 'en-indefinite', word_formation: 'en-wordform', inversion: 'en-inversion', subjunctive: 'en-subjunctive', separable_verbs: 'en-phrasal', collocations: 'en-collocation'};
function topicOfEn(e: Pick<Err, 'original' | 'corrected' | 'category' | 'category_key'>): TopicCode | null {
  if (NOT_GRAMMAR.has(e.category_key)) return null;
  const c = String(e.category || '').toLowerCase(), s = normAnswer(e.corrected), d = diffSpan(e.original, e.corrected), to = d.to.split(' ').filter(Boolean), was = d.from.split(' ').filter(Boolean), only = (re: RegExp) => [...to, ...was].length > 0 && [...to, ...was].every(x => re.test(x));
  // v218: the words that changed say more than a wide name
  const cont = (l: string[]) => l.some((x, i) => /ing$/.test(x) && i > 0 && /^(am|is|are|\S+'(m|s|re))$/.test(l[i - 1])), have = (l: string[]) => l.some(x => /^(have|has|haven't|hasn't)$|'ve$/.test(x));
  if (/relative|betrekkelijk/.test(c) || e.category_key === 'subordinate_clause' && to.some(x => /^(who|which|that|whose|where)$/.test(x))) return 'en-relative'; if (only(/^(this|that|these|those)$/) || /aanwijzend|demonstrativ/.test(c)) return 'en-demonstrative'; if (/bezit|possessi|genitive|genitief/.test(c) || only(/^(my|your|his|its|our|their)$/)) return 'en-possessive'; if (/\bfor\b.*\bsince\b|\bsince\b.*\bfor\b/.test(c)) return 'en-forsince';
  if (only(/^(an?|the)$/) || /^an?\b/.test(c)) return 'en-article'; if (/^(some|any|every|no)(body|one|thing)\b/.test(s) && !/tijd|tense/.test(c) && to.some(x => /^(is|has|was|does|\S+s)$/.test(x))) return 'en-indefinite'; if (/hoeveelheid/.test(c)) return 'en-howmuch'; if (/type (0|1|nul|een)\b/.test(c) && /condi|voorwaard/.test(c)) return 'en-firstcond'; if (/type 3\b/.test(c) && /condi|voorwaard/.test(c)) return 'en-thirdcond'; if (/-ed\b.*-ing\b|-ing\b.*-ed\b/.test(c)) return null;
  if (/vergelijk|compar|superlat|trap\b/.test(c)) return 'en-comparison';
  if (/moda(ls?|al|le)\b/.test(c)) return /(^| )(can|can't|cannot|could|couldn't) /.test(s + ' ') ? 'en-can' : 'en-obligation'; if (/derde persoon|third person/.test(c)) return to.some(x => /^(don't|doesn't)$/.test(x)) ? 'en-dont' : 'en-present';
  if (/phrasal/.test(c)) return 'en-phrasal'; if (/third conditional|mixed conditional/.test(c)) return 'en-thirdcond'; if (/second conditional/.test(c)) return 'en-secondcond'; if (/first conditional|zero conditional/.test(c)) return 'en-firstcond'; if (/question tag/.test(c)) return 'en-tags'; if (/indirect question|indirecte vra/.test(c)) return 'en-indirect'; if (/used to/.test(c)) return 'en-usedto';
  if (/\bthere\b/.test(c)) return 'en-thereis'; if (/gerund|infinitiv|infinitief|verb pattern/.test(c)) return 'en-geruinf'; if (/quantifier|countab|much|telba/.test(c)) return 'en-howmuch'; if (/frequency|frequentie/.test(c)) return 'en-frequency'; if (/adverb|bijwoord/.test(c)) return 'en-adverb';
  if (/past perfect/.test(c)) return 'en-pastperfect'; if (/present perfect.*(past simple|simple past)|(past simple|simple past).*present perfect/.test(c)) return 'en-perfectpast'; if (/present perfect continuous/.test(c)) return 'en-perfectcont'; if (/past continuous/.test(c)) return 'en-pastcont'; if (/simple.*continuous|continuous.*simple/.test(c)) return 'en-simplecont'; if (/present continuous/.test(c)) return 'en-continuous'; if (/present perfect/.test(c)) return 'en-perfect';
  if (/^(present_tense|conjugation)$/.test(e.category_key) && cont(normAnswer(e.corrected).split(' ')) && !was.some(x => /^(am|is|are)$/.test(x)) && !cont(normAnswer(e.original).split(' '))) return 'en-simplecont'; if (/^(past_tense|conjugation|perfect)$/.test(e.category_key) && have(was) && !have(to) && !/(^| )(have|has|had) /.test(s)) return 'en-perfectpast';
  if (/^(word_order|sentence_structure|questions)$/.test(e.category_key)) { if (to.some(x => /^(do|does)$/.test(x))) return 'en-ask'; if (to.some(x => /^did$/.test(x))) return 'en-didnt'; return sameWords(e.original, e.corrected) && [...to, ...was].some(x => /^(always|never|often|usually|sometimes|rarely|seldom)$/.test(x)) ? 'en-frequency' : null; }
  if (only(/^(for|since|ago|yet|already)$/) && ([...to, ...was].some(x => x !== 'for') || FOR_TIME.test(s))) return 'en-forsince'; if (only(/^(much|many|some|any|few|fewer|less|little)$/)) return 'en-howmuch';
  if (e.category_key === 'prepositions') return only(/^(in|on|at)$/) ? 'en-placetime' : 'en-verbprep';
  if (/^(present_tense|conjugation|agreement|negation|questions|auxiliary)$/.test(e.category_key)) { if (to.some(x => /^(am|is|are|isn't|aren't)$/.test(x))) return 'en-be'; if (to.some(x => /^(don't|doesn't)$/.test(x))) return 'en-dont'; if (to.some(x => /^(do|does)$/.test(x))) return 'en-ask'; }
  if (/^(past_tense|negation|questions|auxiliary)$/.test(e.category_key) && /\b(did|didn't)\b/.test(s)) return 'en-didnt'; if (/^(past_tense|participle|perfect)$/.test(e.category_key) && to.some(x => /^(have|has|haven't|hasn't)$/.test(x))) return 'en-perfect';
  for (const k of [e.category_key, ...termKeys(c)]) if (BY_KEY_EN[k]) return BY_KEY_EN[k];
  if (VERB_NAME.test(c)) return to.some(x => /^(am|is|are)$/.test(x)) ? 'en-be' : to.some(x => /^(don't|doesn't)$/.test(x)) ? 'en-dont' : 'en-present';
  return null;
}
/** v215: Spanish. The names of the categories are wide or in any language, so the words that changed tell which rule it was. */
const BY_KEY_ES: Record<string, TopicCode> = {articles: 'es-article', gender: 'es-article', ser_estar: 'es-serestar', present_tense: 'es-present', conjugation: 'es-present', irregular_verbs: 'es-irregular', plural: 'es-plural', adjectives: 'es-adjective', agreement: 'es-adjective', contractions: 'es-preposition', possessives: 'es-possessive',
  demonstratives: 'es-demonstrative', questions: 'es-question', negation: 'es-negation', indefinites: 'es-indefinite', future: 'es-future', gerund: 'es-gerund', past_tense: 'es-past', perfect: 'es-perfect', participle: 'es-perfect', auxiliary: 'es-perfect', pluperfect: 'es-pluperfect', reflexive: 'es-reflexive', comparison: 'es-comparison', object_pronouns: 'es-object', pronouns: 'es-object',
  imperative: 'es-imperative', modal_verbs: 'es-modal', por_para: 'es-porpara', connectors: 'es-connector', conjunctions: 'es-connector', subjunctive: 'es-subjunctive', conditional: 'es-conditional', relative_clause: 'es-relative', relative_pronoun: 'es-relative', passive: 'es-passive', reported_speech: 'es-reported', infinitive: 'es-periphrasis', regencia: 'es-verbprep', prepositions: 'es-preposition',
  word_formation: 'es-wordform', nominalisation: 'es-wordform', collocations: 'es-collocation', quantifiers: 'es-much'};
const NAMED_ES: [RegExp, TopicCode][] = [[/colocaciones|collocat|vaste verbinding/, 'es-collocation'], [/se (impersonal|pasivo)|pasiva refleja/, 'es-impersonal'], [/se accidental|accidental se/, 'es-sevalues'], [/\blo \+|\blo neutro|neutral lo/, 'es-neuterlo'], [/concordancia de género|género y número/, 'es-adjective'], [/\b(muy|mucho)\b/, 'es-much'], [/\bhay\b.*\bestá|\bestá.*\bhay\b/, 'es-hay'], [/\bgustar\b|\bencantar\b/, 'es-gustar'], [/klinkerwissel|stamwissel|cambio vocálico|stem.?chang/, 'es-stemchange'], [/\bcuyo\b/, 'es-cuyo'], [/\bpor\b.*\bpara\b/, 'es-porpara'], [/voorwaardelijke zin|\bsi\b.?-?(zin|clause|oraci)/, 'es-ifclause'],
  [/estilo indirecto|indirecte rede/, 'es-reported'], [/pasiv[ao]|lijdende|passive/, 'es-passive'], [/pluscuamperfecto de(l)? subjuntivo/, 'es-thirdcond'], [/perfecto de(l)? subjuntivo/, 'es-perfectsubj'], [/pluscuamperfecto/, 'es-pluperfect'], [/colocaci[oó]n (pronominal|de(l)? (los )?pronombre)|plaats van (het |de )?(voornaamwoord|pronombre)/, 'es-pronplace']];
const FORMS_ES = {ser: /^(soy|eres|es|somos|sois|son|era|eras|éramos|eran|fue|fui|fueron|ser|sido)$/, estar: /^(estoy|estás|está|estamos|estáis|están|estaba|estabas|estábamos|estaban|estuv\p{L}+|estar|estado)$/u, hay: /^(hay|había|hubo|habrá)$/, haber: /^(he|has|ha|hemos|habéis|han)$/, had: /^había(s|n|mos|is)?$/, pp: /\p{L}(ado|ido|ído)$|^(hecho|dicho|visto|puesto|escrito|abierto|vuelto|roto|muerto|cubierto|descubierto|resuelto|devuelto|frito)$/u,
  article: /^(el|la|los|las|un|una|unos|unas)$/, dem: /^(est|es|aquel|aquell)([eoa]|os|as)?$/, poss: /^(mis?|tus?|sus?|(nuestr|mí|tuy|suy)(o|a|os|as))$/, prep: /^(a|al|de|del|en|con|sin|por|para|sobre|desde|hasta)$/, neg: /^(no|nada|nadie|nunca|tampoco|ning[uú]n[oa]?|jamás)$/, some: /^(alg[uú]n[oa]?s?|algo|alguien|ning[uú]n[oa]?|nada|nadie)$/, clitic: /^(me|te|se|nos|os|lo|la|los|las|le|les)$/, much: /^(muy|much[oa]s?|poc[oa]s?|demasiad[oa]s?|bastantes?)$/};
const IRR_PRET = /^(fui|fuiste|fue|fuimos|fueron|(tuv|estuv|pud|pus|sup|quis|vin|hic|hiz|hub|anduv|dij|traj|\p{L}*duj)(e|iste|o|imos|ieron|eron)|di|dio|diste|dimos|dieron|vio|vi)$/u, IMPERF = /(aba|abas|ábamos|aban|ía|ías|íamos|ían)$|^(era|eras|éramos|eran|iba|ibas|íbamos|iban|veía|veían)$/, REGPAST = /(é|ó|í|aste|iste|aron|ieron|amos|imos)$/;
const STEM_ES = /^(quier|pued|pid|prefier|emp?iez|comienz|cierr|piens|entiend|pierd|duerm|vuelv|cuest|cuent|encuentr|almuerz|jueg|sirv|repit|sig|dic|rec?uerd|muestr|vist|despiert|acuest|sient)(o|e|es|a|as|en|an)$/, SUBJ_ES = /^(sea|seas|sean|seamos|vaya|vayas|vayan|esté|estés|estén|haya|hayas|hayan|(teng|veng|hag|pong|salg|dig|traig|conozc|oig)(a|as|an|amos)|(pued|quier|vuelv|duerm|viv|com|entiend|llam|habl|ayud|estudi|trabaj)(a|as|an|e|es|en))$/;
function topicOfEs(e: Pick<Err, 'original' | 'corrected' | 'category' | 'category_key'>): TopicCode | null {
  if (/^(pronunciation|spelling)$/.test(e.category_key)) return null;   // "word choice" may still be ser or estar, por or para
  const c = String(e.category || '').toLowerCase(), k = e.category_key, s = ` ${normAnswer(e.corrected)} `, d = diffSpan(e.original, e.corrected), X = d.to.split(' ').filter(Boolean), W = d.from.split(' ').filter(Boolean), F = FORMS_ES;
  // only the words that really changed, also when two places in the sentence did
  const to = X.filter(x => !W.includes(x)), was = W.filter(x => !X.includes(x)), has = (l: string[], re: RegExp) => l.some(x => re.test(x)), only = (re: RegExp) => to.length + was.length > 0 && [...to, ...was].every(x => re.test(x));
  if (/ser\s*(y|e|en|x|×|\/|ou|of|o|and|vs\.?|versus)\s*estar/.test(c) || has(to, F.estar) && has(was, F.ser) || has(to, F.ser) && has(was, F.estar)) return / (ha|he|había|fue|fueron|sido) /.test(s) && /pasiv|lijdend/.test(c) ? 'es-passive' : 'es-serestar';
  const joined = X.join(' '), before = W.join(' '), letters = (x: string) => [...x.normalize('NFD').replace(/[^a-zñ]/gi, '')].sort().join('');
  if (/ se me | se te | se le | se nos | se les /.test(s) && !/subj/.test(c) && !/^(lo|la|los|las)$/.test(to.join(' '))) return 'es-sevalues'; if (has(to, /^lo$/) && has(was, /^(el|la)$/) && / lo \p{L}+ /u.test(s) && !/object|voorwerp|pron/.test(c)) return 'es-neuterlo';
  if (has(to, F.had) && / había\p{L}* (\p{L}+ )?\p{L}+(ado|ido|ído|cho|to) /u.test(s)) return 'es-pluperfect';
  if (has(to, F.hay) && has([...was], /^(es|son|está|están|haben?|han?|tienen?)$/) && !has(to, F.pp) || has(was, F.hay) && has(to, /^está(n)?$/)) return 'es-hay';
  if (/ (me|te|le|les|nos) (gust|encant|interes|duel|falt)\p{L}+ /u.test(s) && !/subj/.test(c)) return 'es-gustar';
  // the sentence with "si": the name of the mistake is often only "conditional" or "subjunctive"
  if (/ si (\p{L}+ )?(hubi|no hubi)/u.test(s) && has(to, /^(hubi\p{L}+|habría\p{L}*)$/u)) return 'es-thirdcond';
  if (/ si /.test(s) && (has(to, /(ra|ras|ran|ramos|se|sen)$/) || has(to, /ría(s|n|mos)?$/) || /condici|conditional|voorwaard|\bsi\b/.test(c))) return 'es-ifclause';
  if (has(to, /^hay(a|as|an|amos)$/) && / (haya|hayas|hayan|hayamos) \p{L}+(ado|ido|ído|cho|to) /u.test(s)) return 'es-perfectsubj';
  const subj = /subjun|subjon|conjunctief|aanvoegend/.test(c) || k === 'subjunctive';
  if (subj || has(to, SUBJ_ES) && / (que|cuando|ojalá|quizás?) /.test(s) && !has(to, F.clitic)) {
    if (has(to, /(ra|ras|ran|ramos)$/)) return 'es-imperfectsubj'; if (/ no (creo|creemos|cree|pienso|parece|es verdad|es cierto|estoy segur[oa]) /.test(s) || / (dudo|creo|quizás?|tal vez|es posible|es probable|puede ser|puede) /.test(s)) return 'es-subjdoubt';
    if (/ (cuando|para que|antes de que|hasta que|en cuanto|sin que|después de que) /.test(s)) return 'es-subjtime'; if (/ (busco|buscamos|necesito|necesitamos|no hay|no conozco) /.test(s) && / que /.test(s) && !/ necesit\p{L}+ que /u.test(s)) return 'es-relsubj';
    if (/ (aunque|a menos que|con tal de que|siempre que|a no ser que) /.test(s)) return 'es-condconn'; if (/^ (por favor )?no (me |te |le |lo |la |se |los |las )*\p{L}+ /u.test(s) && !/ que /.test(s)) return 'es-negimperative'; return 'es-subjunctive'; }
  if (/imperativ|gebiedende/.test(c) || k === 'imperative') return /^ (por favor )?no /.test(s) ? 'es-negimperative' : 'es-imperative';
  const both = [...to, ...was]; if (has(both, /^por$/) && has(both, /^para$/)) return 'es-porpara';
  if (has(both, F.much) && only(F.much)) return 'es-much';
  if (NOT_GRAMMAR.has(k)) return /colocaciones|collocat|vaste verbinding/.test(c) ? 'es-collocation' : only(F.prep) ? 'es-preposition' : null;
  if (/(^| )(a|de) el( |$)/.test(before) && has(to, /^(al|del)$/)) return 'es-preposition';
  // a pronoun glued to the verb, or taken off it: only its place was wrong
  if (joined !== before && letters(joined) === letters(before) && has([...X, ...W], F.clitic)) return 'es-pronplace';
  for (const [name, topic] of NAMED_ES) if (name.test(c)) return topic;
  if (has(to, /^estoy|estás|está|estamos|están$/) && / est\p{L}+ \p{L}+ndo /u.test(s) || /gerundio|gerund/.test(c)) return 'es-gerund';
  // the same words in another order: only a pronoun has a rule for that
  const bag = (x: string) => normAnswer(x).split(' ').sort().join(' '); if (bag(e.original) === bag(e.corrected)) return has([...X, ...W], F.clitic) ? 'es-pronplace' : null;
  if (/^(comparison)$/.test(k) || has(to, /^(mejor|peor|mayor|menor)(es)?$/) && has(was, /^(más|bueno|buena|malo|bien|grande)$/) || has(both, /^(tan|tanto|que|como|de)$/) && / (más|menos|tan|tant[oa]s?|mejor|peor) /.test(s) && only(/^(tan|tant[oa]s?|que|como|de|más|menos)$/)) return 'es-comparison';
  if (/bijvoeglijk|adjetiv|adjectiv/.test(c)) return 'es-adjective'; if (/vergelijk|compara/.test(c)) return 'es-comparison'; if (/lidwoord|artículo|articulo|geslacht|género/.test(c)) return 'es-article'; if (/meervoud|plural|enkelvoud/.test(c)) return 'es-plural'; if (/wederker|reflexi/.test(c)) return 'es-reflexive';
  if (/betrekkelijk|relativ/.test(c) && !/superlativ/.test(c) || k === 'relative_clause') return has(X, F.prep) || / (a|de|con|en|por|para) (el|la|los|las) que /.test(s) ? 'es-relprep' : 'es-relative';
  if (/vraagwoord|interrogativ|question word/.test(c) || to.length > 0 && to.every(x => /^(cuál(es)?|qué|quién(es)?|dónde|cómo|cuándo|cuánt[oa]s?)$/.test(x))) return 'es-question';
  if (/ (hace|desde|desde hace|todavía|ya|dentro de) /.test(` ${to.join(' ')} `) || /tijdsbepaling|expresiones de tiempo|tiempo transcurrido/.test(c)) return 'es-timeword';
  if (/ (dej|acab|vuelv|volv|empie|empez|sig|segu|comen|comien|suel|sol|pon|pus)\p{L}* (de|a) \p{L}+r /u.test(s) && has(to, /^(de|a)$/) || /per[ií]frasis/.test(c)) return 'es-periphrasis';
  if (/condicional|conditional/.test(c) && has(to, /ría(s|n|mos)?$/)) return 'es-conditional';
  const past = /^(past_tense|perfect|participle|pluperfect|auxiliary|conjugation|present_tense|irregular_verbs)$/.test(k) || /verleden|pasado|pretérito|preterito|perfecto|indefinido|tijd(en)?$|tense|voltooid|hulpwerk|participi/.test(c);
  if (past) {
    if (/ (he|has|ha|hemos|han) (\p{L}+ )?\p{L}+(ado|ido|ído|cho|to) /u.test(s) && (has(to, F.haber) || has(to, F.pp))) return 'es-perfect';
    if (/imperfecto.*(indefinido|perfecto)|indefinido.*imperfecto|imperfect.*(preterite|perfect)/.test(c) || has(to, IMPERF) && has(was, REGPAST) && !has(was, IMPERF) || has(to, IMPERF) && has(was, IRR_PRET) || has(was, IMPERF) && (has(to, IRR_PRET) || has(to, REGPAST))) return 'es-pastchoice';
    if (has(to, /(ré|rás|rá|remos|rán)$/)) return 'es-futuresimple'; if (has(to, /ría(s|n|mos)?$/) && /condic|zou/.test(c)) return 'es-conditional';
    if (has(to, IRR_PRET)) return 'es-pastirreg'; if (has(to, IMPERF)) return 'es-imperfect'; if (k === 'past_tense' || has(to, /(é|ó|aste|iste|aron|ieron)$/)) return 'es-past';
  }
  if (/ (voy|vas|va|vamos|van) a \p{L}+r /u.test(s) && has([...X], /^a$/)) return 'es-future';
  if (k === 'future' || /futuro|toekomst|future/.test(c)) return has(to, /(ré|rás|rá|remos|rán)$/) ? 'es-futuresimple' : 'es-future'; if (k === 'conditional' && has(to, /ría(s|n|mos)?$/)) return 'es-conditional';
  if (/^(present_tense|conjugation|agreement|irregular_verbs)$/.test(k) || /werkwoord|verbo|verb\b|conjuga|presente|persoonsvorm|irregular/.test(c)) { if (/ (tengo|tienes|tiene|tenemos|tienen) que /.test(s) && has(to, /^(que|teng\p{L}|tien\p{L}+|tenemos)$/u) || / hay que /.test(s)) return 'es-modal';
    if (has(to, STEM_ES)) return 'es-stemchange'; if (has(to, /^(me|te|se|nos)$/)) return 'es-reflexive'; if (has(to, /^(soy|eres|es|somos|son|voy|vas|va|vamos|van|teng\p{L}|tien\p{L}+|hago|doy|sé|salgo|vengo|vien\p{L}+|pongo|digo|traigo|conozco|veo|oigo|estoy|estás|está|estamos|están)$/u)) return 'es-irregular'; if (/^(present_tense|conjugation|agreement|irregular_verbs)$/.test(k) === false && /persoonsvorm|conjuga|vervoeging|presente/.test(c)) return 'es-present'; }
  if (k === 'prepositions' || only(F.prep)) { const v = / (depend\p{L}+|pens\p{L}+|piens\p{L}+|soñ\p{L}+|sueñ\p{L}+|cas\p{L}+|enamor\p{L}+|acuerd\p{L}+|acord\p{L}+|olvid\p{L}+|insist\p{L}+|consist\p{L}+|cont\p{L}+|cuent\p{L}+ con|trat\p{L}+ de|quej\p{L}+|confi\p{L}+|encarg\p{L}+|particip\p{L}+|fij\p{L}+|dedic\p{L}+|acostumbr\p{L}+|empie\p{L}+ a|empez\p{L}+|ayud\p{L}+|aprend\p{L}+|invit\p{L}+) /u; return v.test(s) ? 'es-verbprep' : 'es-preposition'; }
  if (only(F.dem) && has(both, F.dem)) return 'es-demonstrative'; if (has(to, F.poss) && has(was, F.poss)) return 'es-possessive';
  if (has(to, F.some) && has(was, F.some)) return 'es-indefinite'; if (k === 'negation' || only(F.neg)) return 'es-negation';
  if (/^(object_pronouns|pronouns|reflexive)$/.test(k) || only(F.clitic)) { if (k === 'reflexive' || /reflexi|wederker/.test(c)) return 'es-reflexive'; if (has(to, /^(le|les)$/) || / se (lo|la|los|las) /.test(s) || /indirect|meewerkend/.test(c)) return 'es-indirect'; if (k !== 'pronouns' || has(to, F.clitic)) return only(F.article) && k === 'articles' ? 'es-article' : 'es-object'; }
  if (only(/^(desde|hace|ya|todavía|aún|durante|hasta)$/)) return 'es-timeword'; if (/^(connectors|conjunctions)$/.test(k) && has(to, /^(embargo|además|tanto|eso)$/)) return 'es-linking';
  if (k === 'agreement' && has(to, /^\p{L}+(o|e|an|en|amos|emos|imos|as|es)$/u) && /werkwoord|verbo|verb|sujeto|onderwerp|subject/.test(c)) return 'es-present';
  for (const x of [k, ...termKeys(c)]) if (BY_KEY_ES[x]) return BY_KEY_ES[x];
  if (only(F.article)) return 'es-article';
  return null;
}
/** Conjunctions that send the verb to the end; "als", "of" and "toen" too, but only after the beginning of the sentence. */
const SUB = /(^| )(omdat|dat|terwijl|hoewel|zodat|voordat|nadat|totdat|doordat|wanneer|als|of|toen) /;
const SUBJECT = /^(ik|jij|je|u|hij|zij|ze|wij|we|jullie|het|dit|dat|de|een|mijn|jouw|zijn|haar|ons|onze|hun|en|maar|want|dus|of|wie|wat|waar|wanneer|hoe|waarom|welke?)$/;
/** The topic of the exercises that practises this mistake; null = not one of them (pronunciation, spelling …). */
export function topicOf(x: Pick<Err, 'original' | 'corrected' | 'category' | 'category_key' | 'rule'>, lang = 'nl'): TopicCode | null {
  const e = {...x, category: x.rule || x.category};   // v218: the report keeps wide categories; the name the analysis gave says which rule it was
  if (lang === 'es') return topicOfEs(e);   // v215
  if (lang === 'de') return topicOfDe(e);   // v216
  if (lang === 'fr') return topicOfFr(e);   // v217
  if (NOT_GRAMMAR.has(e.category_key)) return null;
  if (lang === 'pt') return topicOfPt(e) || byWords(e, lang); if (lang === 'en') return topicOfEn(e) || (/-ed\b.*-ing\b|-ing\b.*-ed\b/i.test(e.category) ? null : byWords(e, lang));
  const c = String(e.category || '').toLowerCase(), terms = termKeys(c);
  if (/moda(al|le)/.test(c)) return 'nl-modal';
  if (/scheidba/.test(c)) return 'nl-separable';
  // v218
  if (/reflexi|wederkerend/.test(c)) return 'nl-reflexive'; if (/vast(e)? voorzetsel/.test(c)) return 'nl-verbprep'; if (/indirecte (vra|rede)/.test(c)) return 'nl-indirect'; if (/\ber\b/.test(c)) return 'nl-er';
  for (const k of ['demonstratives', 'possessives', 'object_pronouns', 'reflexive', 'indefinites', 'negation']) if (terms.includes(k) && BY_KEY[k]) return BY_KEY[k];
  if (/^(auxiliary|participle|past_tense|perfect)$/.test(e.category_key) && !terms.includes('pluperfect')) { const d = diffSpan(e.original, e.corrected), a = d.from.split(' '), b = d.to.split(' '), H = /^(heb|hebt|heeft|hebben)$/, Z = /^(ben|bent|is|zijn)$/; if (a.some(w => H.test(w)) && b.some(w => Z.test(w)) || a.some(w => Z.test(w)) && b.some(w => H.test(w))) return 'nl-aux'; }
  if (e.category_key === 'inversion') { const a = normAnswer(e.original).split(' '), b = normAnswer(e.corrected).split(' '); if (a.length === b.length && a.filter((w, i) => w !== b[i]).length === 1) return 'nl-present'; }   // "begint jij" → "begin jij": the order was right
  if (terms.includes('comparison')) return 'nl-comparison'; if (/(^|[^n])voltooid verleden|plusquamperfectum/.test(c)) return 'nl-pluperfect'; if (terms.includes('relative_clause')) return 'nl-relative';   // "onvoltooid verleden tijd" is the ordinary past
  if (e.category_key === 'past_tense' && /voltooid|perfect/.test(c) && !/onvoltooid|imperfect/.test(c)) return 'nl-participle';
  // "word order" is a wide name: the right sentence tells which rule it was, and otherwise it is left out
  if (e.category_key === 'word_order' || e.category_key === 'sentence_structure') {
    const s = normAnswer(e.corrected), bag = (x: string) => normAnswer(x).split(' ').sort().join(' ');
    if (bag(e.original) !== bag(e.corrected)) return null;
    return SUB.test(s) ? 'nl-subclause' : SUBJECT.test(s.split(' ')[0]) ? null : 'nl-inversion';
  }
  if (/vraagzin|vragen maken|ja\/nee-vra/.test(c) && !/^(wie|wat|waar|wanneer|hoe|waarom|welke?)$/.test(diffSpan(e.original, e.corrected).to)) return 'nl-ask'; if (/relatie(f|ve)/.test(c)) return 'nl-relative';
  if (/plaats van (het|de) (werkwoord|persoonsvorm)/.test(c)) return SUB.test(normAnswer(e.corrected)) ? 'nl-subclause' : 'nl-inversion';
  for (const k of [e.category_key, ...terms]) if (BY_KEY[k]) return BY_KEY[k];
  if (VERB_NAME.test(c)) return 'nl-present';
  return byWords(e, 'nl');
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
/** v237: heard wrong by the recording, no mistake of the learner. */
export const heardWrong = (e: Err & {why?: string; status?: string; edited?: boolean}, lang: string) => misheard(e, lang, !!topicOf(e, lang));
/** v237 (owner): the mistakes against the grammar. Another word (maken / lezen) often has more good answers; it is practised only when the teacher approved it. */
const grammatical = (e: Err & {type?: string}, topic: TopicCode | null) => !!topic || !NOT_GRAMMAR.has(e.category_key) && !/^(word_choice|pronunciation)$/.test(e.type || '');
/** What may be used of the published reports. */
export const keptMistakes = (reports: {lesson_date: string; final: unknown}[], lang: string): LessonMistake[] => reports.flatMap(r => errorsOf(r.final as Parameters<typeof errorsOf>[0])
  .filter(e => e.status !== 'rejected' && !e.later && e.certainty === 'certain' && e.kind === 'error' && e.original && e.corrected && !notAnError(e.original, e.corrected, lang) && !heardWrong(e, lang)).map(e => ({...e, lesson_date: r.lesson_date})));
/** v218: the mistakes for the round "Fouten verbeteren": the certain ones and those the teacher approved or corrected; never something that is
 *  no mistake (we for wij, a comma), each one once. v221: nor something only the lesson could tell (chamá-lo for chamá-los). */
export function ownMistakes(reports: {id: string; final: unknown}[], lang: string): {key: string; original: string; corrected: string; why?: string; said?: string; /** v237: the rule it is about */ topic?: TopicCode}[] {
  const seen = new Set<string>();
  return reports.flatMap(r => errorsOf(r.final as Parameters<typeof errorsOf>[0]).filter(e => e.status !== 'rejected' && !e.later && e.original && e.corrected && (e.status === 'approved' || !!e.edited || e.certainty === 'certain' && e.kind === 'error') && !notAnError(e.original, e.corrected, lang) && !heardWrong(e, lang) && (e.status === 'approved' || !!e.edited || grammatical(e, topicOf(e, lang))) /* v237 */ && !oddSentence(e, lang) /* v234 */ && !needsLesson({...e, category: [e.rule, e.category].join(' ')}, lang))
    .map(e => { const topic = topicOf(e, lang); return {key: `err:${r.id}:${e.id}`.slice(0, 200), original: e.original, corrected: e.corrected, why: e.why, ...(e.said ? {said: e.said} : {}), ...(topic ? {topic} : {})}; })).filter(e => { const k = (e.original + '|' + e.corrected).toLowerCase(); return seen.has(k) ? false : !!seen.add(k); });
}
/** The same for teacher and learner: both may read the published reports. Without them the exercises work as before. */
export async function loadFocus(db: SupabaseClient, studentId: string, words: Word[], lang: string, day: string): Promise<Focus[]> {
  try {
    const [r, m] = await Promise.all([db.rpc('student_lesson_summaries', {sid: studentId}), db.rpc('memory_focus', {sid: studentId})]); if (r.error) return [];
    return lessonFocus(keptMistakes(((r.data || []) as {lesson_date: string; final: unknown}[]).slice(0, 20), lang), words, day, new Map(((m.error ? [] : m.data || []) as {key: string; status: string}[]).map(x => [x.key, x.status])), lang);
  } catch { return []; }
}
