// v207: the daily session (pure, unit-tested, no AI, no database). The owner, 28 December 2026: words come by themselves, first
// those of the canvas and otherwise words of the learner's level; a session of about six short rounds: flashcards, filling in
// words, three sentences per grammar topic and the mistakes of the lesson; words and sentences come back over time.
import {loadBank, termKey, type BankItem} from '../wordbank/index.ts';
import {normAnswer} from '../answers.ts';
import type {RouteState, Round, RoundKind} from '../route.ts';
import {NL_WORDS} from './bankNlWords.ts';
import {ptWordExercise, PT_WORDS} from './bankPt.ts';
import {easier, share, takeMix, type TopicPlan} from './adapt.ts';
import {levelOfVariant, numbersAt, pickFixed} from './bank.ts';
import type {Exercise} from './check.ts';
import {pickDaily} from './daily.ts';
import {coreOf, fixedWord, LEAD, looseAnswers, type FixedLang, type WordRow} from './fixed.ts';
import {FIXED_LANGS} from './langs.ts';
import {bankLevel} from './levelWords.ts';
import {hash, type Combo, type Wrong} from './plan.ts';

/** How long a session is: the number the teacher chose (word_practice.per_day) stands for short, normal or long. */
export const LENGTHS = [{per: 5, label: 'Kort', words: 4, grammar: 2}, {per: 10, label: 'Gewoon', words: 6, grammar: 3}, {per: 15, label: 'Lang', words: 8, grammar: 4}];
export const lengthOf = (perDay: number) => LENGTHS[perDay < 8 ? 0 : perDay < 13 ? 1 : 2];
export const FLASH = 5, ERRORS = 3, MATCH = 5, ROUNDS = 6, NEW_A_DAY = 2;
/** A known word comes back after a month, a fixed sentence at the earliest after two days (the longest ago first). */
export const WORD_REST = 30, SENTENCE_REST = 2;
const DAY = 864e5, minus = (day: string, n: number) => new Date(Date.parse(day) - n * DAY).toISOString().slice(0, 10);

export type OwnWord = {id: string; term: string; translation: string; status?: string | null; source?: string | null; pos?: string | null; created_at?: string | null};

/* ---- one exercise for a word ---- */
/** v248: words with the same meaning that fit the same sentence. With another first letter than the one on the screen: "Goede zin, maar …". */
const SAME_NL: Record<string, string[]> = {televisie: ['tv'], boterham: ['broodje'], blad: ['blaadje'], moeder: ['mama'], vader: ['papa'], oma: ['grootmoeder'], opa: ['grootvader'], patat: ['friet'], koelkast: ['ijskast'], bruiloft: ['trouwerij'], gemeentehuis: ['stadhuis'], verjaardagsfeest: ['verjaardagsfeestje', 'verjaardag'], lang: ['groot'], sollicitatiegesprek: ['gesprek'], kassabon: ['bon']};
const NL: FixedLang = {lang: 'nl', rules: {}, rows: [], words: NL_WORDS, approved: NL_WORDS.map(b => b.nr), verb: () => '', names: {}, allows: () => false, same: w => SAME_NL[w] || [], forms: () => [], slips: () => [], small: /^(de|het|een) /, common: new Set()};
const rowsOf = (lang: string): WordRow[] => (lang === 'nl' ? NL_WORDS : FIXED_LANGS[lang] ? FIXED_LANGS[lang].words.filter(b => FIXED_LANGS[lang].approved.includes(b.nr)) : []);
/** The word itself, without the article: "de kaas" is asked as "kaas". */
const core = (term: string) => term.trim().replace(/\s+/g, ' ').replace(/^(?:(?:de|het|een|zich|the|an?|to|os?|as?|uma?|el|los|las?|una?|der|die|das|eine?|sich|les?|une) (?=\S)|l['’](?=\S))/i, '');
/** A meaning stands without its article ("turtle", not "the turtle"): for a noun in any language, otherwise only de and het. */
const bare = (term: string, meaning: string) => meaning.replace(/^(?:(?:de|het|een|the|os?|as?|uma?|el|los|las?|una?|der|die|das|eine?|les?|une) |l['’])\S/i.test(term.trim()) ? /^(the|an?|de|het|een|os?|as?|uma?|el|los|las?|una?|les?|une|der|die|das|eine?) (?=\S)/i : /^(de|het) (?=\S)/i, '');
/** The meaning without what gives the answer away: "the hotel" is no help for "het hotel". */
export const clue = (term: string, translation: string) => translation.split(/\s*;\s*/).map(x => x.trim()).filter(x => x && termKey(core(x)) !== termKey(core(term))).map(x => bare(term, x)).join('; ').slice(0, 200);
const found = new Map<string, Map<string, unknown>>();
function sentences(lang: string): Map<string, unknown> {
  if (!found.has(lang)) found.set(lang, new Map(lang === 'pt' ? PT_WORDS.map(b => [termKey(coreOf(lang, b.word)), b]) : rowsOf(lang).flatMap(b => [b.word, ...(FIXED_LANGS[lang]?.same(b.word, '') || [])].map(x => [termKey(coreOf(lang, x)), b] as const))));
  return found.get(lang)!;
}
/** The fixed sentence for this word; without one (most words of the canvas) the meaning and the first letter. null = nothing to ask. */
export function wordExercise(lang: string, w: OwnWord): Exercise | null {
  const translation = w.translation.trim(), meaning = clue(w.term, translation), row = sentences(lang).get(termKey(coreOf(lang, w.term)));
  if (row) {
    const e = lang === 'pt' ? ptWordExercise(row as Parameters<typeof ptWordExercise>[0], w) : fixedWord(row as WordRow, w, FIXED_LANGS[lang] || NL);
    return {...e, cue: meaning, extra: {alone: false, ...(meaning ? {meaning, ...(e.extra?.meant ? {meant: true} : {})} : {})}, notes: meaning ? e.notes : []};
  }
  const word = coreOf(lang, w.term);
  if (!LEAD[lang] || !meaning || word.length > 40 || word.split(' ').length > 5 || /[/;,()[\]…]|\.\.|\d/.test(word)) return null;
  return {vocab_id: w.id, term: w.term.slice(0, 200), topic: null, form: 'word', variant: 'los-1', sentence: LEAD[lang], instruction: 'Schrijf het woord bij deze betekenis.', cue: meaning, hints: [], options: [], answers: looseAnswers(w.term, lang, w.pos), forms: [], extra: {meaning, meant: true, first: true, alone: false}, notes: [{k: '{0} = {1}', a: [w.term, translation]}]};
}

/* ---- which words today ---- */
const FROM: Record<string, number> = {canvas: 0, lesson: 1, ai: 1, error: 1, teacher: 2, student: 3, level: 5};
/** Repetition first, but always a few new ones; new ones from the canvas first, words of the level last. */
export function wordsOfToday(o: {words: OwnWord[]; schedule: Combo[]; count: number; day: string}): {due: OwnWord[]; fresh: OwnWord[]; /** words of the level that are still needed */ short: number} {
  const by = new Map(o.words.map(w => [w.id, w])), plan = o.schedule.filter(c => !c.topic), known = new Set(plan.map(c => c.vocab_id)), rested = minus(o.day, WORD_REST);
  const due = plan.filter(c => by.has(c.vocab_id) && (c.done_at ? c.done_at.slice(0, 10) <= rested : c.due_on <= o.day)).sort((a, b) => Number(!!a.done_at) - Number(!!b.done_at) || a.due_on.localeCompare(b.due_on)).map(c => by.get(c.vocab_id)!);
  const fresh = o.words.filter(w => !known.has(w.id) && w.status !== 'mastered').map((w, i) => ({w, i})).sort((a, b) => (FROM[a.w.source || ''] ?? 4) - (FROM[b.w.source || ''] ?? 4) || String(b.w.created_at || '').localeCompare(String(a.w.created_at || '')) || a.i - b.i).map(x => x.w);
  const room = Math.max(Math.min(NEW_A_DAY, o.count), o.count - due.length), fill = fresh.slice(0, room), back = due.slice(0, o.count - fill.length);
  return {due: back, fresh: fill, short: room - fill.length};
}
/** New words of the learner's own level that are not in the list yet; is that level finished, then of the next one and at last of the ones below. */
export async function wordsForLevel(lang: string, level: string | null | undefined, have: string[], n: number, seed = ''): Promise<{term: string; translation: string; pos: string | null}[]> {
  if (n < 1) return [];
  const bank: BankItem[] = await loadBank(lang), known = new Set(have.map(x => termKey(core(x)))), levels = ['A1', 'A2', 'B1', 'B2'], from = levels.indexOf(bankLevel(level));
  const list = bank.length ? bank.filter(w => w.cat !== 'saying' && w.cat !== 'proverb').map(w => ({term: w.term, translation: w.en, level: w.level as string, pos: w.cat === 'verb' || w.cat === 'adjective' || w.cat === 'expression' ? w.cat : /^(de|het|os?|as?|der|die|das) /.test(w.term) ? 'noun' : null}))
    : rowsOf(lang).map(b => { const term = FIXED_LANGS[lang]?.listed?.(b.word) || b.word; return {term, translation: b.mean, level: b.level as string, pos: term === b.word ? null : 'noun'}; });
  const said = (w: {term: string}) => (sentences(lang).has(termKey(coreOf(lang, w.term))) ? 0 : 1);   // words with a sentence first
  return [...levels.slice(from), ...levels.slice(0, from).reverse()].flatMap(l => list.filter(w => w.level === l && w.translation && !known.has(termKey(core(w.term)))).sort((a, b) => said(a) - said(b) || hash(a.term + seed) - hash(b.term + seed))).filter(w => wordExercise(lang, {id: '', ...w})).slice(0, n).map(({term, translation, pos}) => ({term, translation, pos}));
}

/* ---- the sentences of one topic ---- */
type Stocked = {id: string; vocab_id: string | null; topic: string | null; form: string; variant?: string; status?: string; used_on?: string | null; sentence?: string; answers?: string[][]};
export function topicOfToday<T extends Stocked>(o: {items: T[]; topic: string; count: number; day: string; seed: string; schedule: Combo[]; wrong?: Wrong[]; /** v254: how many sentences of which level */ plan?: TopicPlan}): T[] {
  if (o.plan) { const {plan, ...x} = o; return takeMix(o.items.filter(e => e.topic === o.topic && !e.used_on && (e.status || 'active') === 'active'), plan, o.count, (items, count) => (count > 0 ? topicOfToday({...x, items, count}) : [])); }
  const mine = o.items.filter(e => e.topic === o.topic && !e.used_on && (e.status || 'active') === 'active');
  const first = pickDaily({items: mine, combos: o.schedule, topics: [o.topic], count: o.count, day: o.day, seed: o.seed, wrong: o.wrong}), has = new Set(first.map(e => e.id));
  return [...first, ...mine.filter(e => !has.has(e.id)).sort((a, b) => hash(a.id + o.seed + o.day) - hash(b.id + o.seed + o.day))].slice(0, o.count);
}
/** Sentences that may come back because the topic has nothing new left: the longest ago first. */
export const sentencesBack = (items: Stocked[], topic: string, n: number, day: string) => items.filter(e => e.topic === topic && !e.vocab_id && e.used_on && e.used_on <= minus(day, SENTENCE_REST) && (e.status || 'active') === 'active').sort((a, b) => a.used_on!.localeCompare(b.used_on!)).slice(0, Math.max(0, n)).map(e => e.id);

/** v254: what must be put ready for one topic: sentences of the learner's level, and of one level lower while the topic is hard. What
 *  waits from an earlier, lower level does not count. Is the own level finished, then what was asked at least a week ago comes back,
 *  then lower sentences that are new, and at last what was asked two days ago. */
export function stockFor(o: {old: Stocked[]; plan: TopicPlan; level: string; count: number; extra: number; day: string; wrong?: Wrong[]; list?: {id: string; term: string}[]}): {items: Exercise[]; back: string[]} {
  const {plan} = o, want = share(plan, o.count), items: Exercise[] = [], back: string[] = [], at = (l: string) => o.old.filter(x => x.topic === plan.topic && levelOfVariant(x.variant) === l);
  const have = o.old.map(x => x.variant || ''), waits = (l: string) => at(l).filter(x => x.status === 'active' && !x.used_on).length;
  const fresh = (l: string, n: number) => { if (n < 1) return 0; const x = pickFixed([plan.topic], o.level, Math.ceil(n / 3) * 4, [...have, ...items.map(e => e.variant)], o.wrong || [], numbersAt(plan.topic, l), o.list || []).slice(0, n); items.push(...x); return x.length; };
  const again = (l: string, n: number, day = o.day) => { const ids = sentencesBack(at(l).filter(x => !back.includes(x.id)), plan.topic, n, day); back.push(...ids); return ids.length; };
  const week = minus(o.day, 7 - SENTENCE_REST);
  let short = 0;
  if (plan.low && want.low) { let n = want.low - waits(plan.low); n -= fresh(plan.low, n + 1); if (n > 0) n -= again(plan.low, n); short += Math.max(0, n); }
  let n = want.own + short - waits(plan.own); n -= fresh(plan.own, n + o.extra); if (n > 0) n -= again(plan.own, n, week);
  if (n > 0 && plan.low) n -= Math.max(0, waits(plan.low) - want.low); if (n > 0 && plan.low) n -= fresh(plan.low, n);
  if (n > 0) n -= again(plan.own, n); if (n > 0 && plan.low) again(plan.low, n);
  return {items, back};
}

/* ---- the rounds ---- */
type Need = {flash: unknown[]; words: unknown[]; grammar: {topic: string; items: unknown[]; easy?: boolean}[]; match: unknown[]; errors: unknown[]};
/** Flashcards → words → grammar (one round per topic) → pairs when there is room → mistakes of the lesson. Empty rounds are left out. */
export function planSession(day: string, x: Need): RouteState {
  const round = (kind: RoundKind, items: unknown[], topic?: string, easy?: boolean): Round[] => (items.length ? [{kind, n: items.length, items, ...(topic ? {topic} : {}), ...(easy ? {easy} : {})}] : []);
  const flash = x.flash.length > 1 ? round('flashcards', x.flash.slice(0, FLASH)) : [], mistakes = x.errors.filter(e => !(e as {rule?: boolean}).rule).slice(0, ERRORS), last = x.errors.indexOf(x.errors.filter(e => !(e as {rule?: boolean}).rule)[ERRORS]), errors = round('errors', mistakes.length ? x.errors.slice(0, last < 0 ? undefined : last) : []) /* v237: + a sentence about the rule after each mistake */, body = [...round('words', x.words), ...x.grammar.flatMap(g => round('grammar', g.items, g.topic, g.easy))];
  const match = x.match.length > 2 && flash.length + body.length + errors.length < ROUNDS ? round('match', x.match.slice(0, MATCH)) : [];
  return {v: 1, day, rounds: [...flash, ...body, ...match, ...errors], cur: 0, pos: 0, res: [], done: false};
}
/** The rounds with exercises that are written down together as today's daily exercises. */
export const isWx = (k: RoundKind) => k === 'words' || k === 'grammar';
export const lastWx = (r: Pick<RouteState, 'rounds'>) => r.rounds.reduce((n, x, i) => (isWx(x.kind) ? i : n), -1);
/** v209: "Ik eet een ___ met kaas" gives kaas away, so the exercise that asks kaas comes first. The rest keeps its order. */
export function hideAnswers<T extends Stocked>(items: T[]): T[] {
  const gives = (a: T, b: T) => ` ${normAnswer(a.sentence || '')} ${normAnswer(a.sentence || '').replace(/(?<=\p{L})'(?=\p{L})/gu, "' ")} `.includes(` ${normAnswer(b.answers?.[0]?.[0] || '')} `), left = [...items], out: T[] = [];
  while (left.length) { const i = left.findIndex(a => !left.some(b => b !== a && gives(a, b))); out.push(...left.splice(Math.max(0, i), 1)); }
  return out;
}
/** Today's exercises out of what is ready: the same for the learner and for the teacher who tries them. */
export function sessionItems<T extends Stocked>(o: {items: T[]; words: OwnWord[]; schedule: Combo[]; topics: string[]; perDay: number; day: string; seed: string; wrong?: Wrong[]; /** v254 */ plans?: TopicPlan[]}): {words: T[]; fresh: OwnWord[]; grammar: {topic: string; items: T[]; easy?: boolean}[]} {
  const size = lengthOf(o.perDay), stock = new Map<string, T>();
  for (const e of o.items) if (e.vocab_id && !e.topic && !e.used_on && (e.status || 'active') === 'active' && !stock.has(e.vocab_id)) stock.set(e.vocab_id, e);
  const w = wordsOfToday({words: o.words.filter(x => stock.has(x.id)), schedule: o.schedule, count: size.words, day: o.day});
  return {words: hideAnswers([...w.due, ...w.fresh].map(x => stock.get(x.id)!).sort((a, b) => hash(a.id + o.day) - hash(b.id + o.day))), fresh: w.fresh,
    grammar: o.topics.map(topic => { const plan = o.plans?.find(p => p.topic === topic), items = topicOfToday({items: o.items, topic, count: size.grammar, day: o.day, seed: o.seed, schedule: o.schedule, wrong: o.wrong, plan});
      return {topic, items: plan ? easier(items as (T & Exercise)[], plan) as T[] : items, ...(plan?.hard ? {easy: true} : {})}; }).filter(g => g.items.length)};
}

/** v211: the exercises of today that went wrong, for one more try at the end. With the most help again: they were not known. */
export function toRedo<T extends {id: string; right?: number}>(r: {rounds: Round[]; redo?: string[]}): T[] {
  const ids = new Set(r.redo || []); return r.rounds.filter(x => isWx(x.kind)).flatMap(x => (x.items || []) as T[]).filter(e => ids.has(e.id)).map(e => ({...e, right: 0}));
}
