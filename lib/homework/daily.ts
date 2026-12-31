// v243 (owner, 30 December 2026): "bij huiswerk … dat er gewoon daily oefeningen staan, tenzij huiswerk dat AI gegenereerd oefeningen is
// door de leerling zelf". Homework of the teacher is made of the fixed, checked sentences of the daily exercises: no AI and no cost.
// An item keeps the number of its sentence (`wx`), so a sentence that is corrected later is also corrected in homework that is waiting.
// The other fields are the same as in all homework: the answers, the score and the page of the teacher work as before. Pure.
import {bankFor, exerciseOf, saidIn} from '../wordex/bank.ts';
import {filled, judge, type Exercise} from '../wordex/check.ts';
import {hash} from '../wordex/plan.ts';
import {hideAnswers} from '../wordex/session.ts';
import {topicTitle, TOPICS, type TopicCode} from '../wordex/topics.ts';

export type DailyItem = {type: 'fill_in' | 'multiple_choice'; prompt: string; passage: string; options: string[]; answer: string; accept: string[]; explanation: string; block: number; topic: string; /** the number of the fixed sentence */ wx: string};
export type DailySection = {title: string; instruction: string; example: string; passage: string; topic: string; start: number};
export const MAX_HW_TOPICS = 4, HW_LENGTHS = [5, 10, 15];
/** Two gaps are written as one answer: "haal … op". Nothing filled in ("I don't know") is kept as a dash. */
const SEP = ' … ', NONE = '—';
export const packAnswer = (given: string[]) => (given.some(x => x.trim()) ? given.map(x => x.trim()).join(SEP) : NONE);
export const unpackAnswer = (s: string) => (!s || s === NONE ? [] : s.split(SEP));
export const isRight = (e: Exercise, given: string) => given !== NONE && !!given && judge(unpackAnswer(given), e) === 'correct';
export const promptOf = (e: Exercise, tr: (k: string) => string = x => x) => { const help = [e.cue, ...e.hints.map(tr)].filter(Boolean).join(', '); return e.sentence + (help ? ` (${help})` : ''); };

export function dailyItem(e: Exercise, block: number): DailyItem {
  return {type: e.options.length ? 'multiple_choice' : 'fill_in', prompt: promptOf(e), passage: '', options: e.options, answer: packAnswer(e.answers[0]), accept: e.answers.slice(1).map(packAnswer), explanation: '', block, topic: topicTitle(e.topic), wx: e.variant};
}
const wxOf = (it: unknown) => String((it as {wx?: unknown} | null)?.wx || '');
/** The sentences of this homework as they are today; null = other homework (made by the AI before, or typed). */
export function dailySet(items: unknown): Exercise[] | null {
  if (!Array.isArray(items) || !items.length || !items.every(wxOf)) return null;
  const l = items.map(it => exerciseOf(wxOf(it))); return l.every(Boolean) ? l as Exercise[] : null;
}
export const usedIn = (sets: ({items?: unknown[]} | null | undefined)[]) => sets.flatMap(s => (Array.isArray(s?.items) ? s!.items! : []).map(wxOf)).filter(Boolean);

/** Homework about these topics: evenly spread, sentences of the learner's level first that were not asked before, and first of all the ones
 *  that look like an own mistake. used = the ones of earlier homework and daily exercises (they come last, never not at all). */
export function pickDaily(o: {topics: TopicCode[]; level: string; count: number; seed: string; used?: string[]; said?: Map<string, string[]>; /** never these */ not?: string[]}): Exercise[] {
  const used = new Set(o.used || []), no = new Set(o.not || []), topics = [...new Set(o.topics)];
  const lists = topics.map(t => bankFor(t, o.level).map((b, i) => ({b, v: 'vast-' + b.nr, i})).filter(x => !no.has(x.v))
    .map(x => ({...x, late: used.has(x.v) ? 1 : 0, mine: saidIn(x.b, o.said?.get(t) || []) ? 0 : 1, own: x.b.level === bankFor(t, o.level)[0].level ? 0 : 1, h: hash(x.v + '|' + o.seed)}))
    .sort((a, b) => a.late - b.late || a.mine - b.mine || a.own - b.own || a.h - b.h));
  const take = topics.map(() => 0); let left = o.count;
  while (left > 0 && lists.some((l, i) => take[i] < l.length)) for (let i = 0; i < lists.length && left > 0; i++) if (take[i] < lists[i].length) { take[i]++; left--; }
  return lists.flatMap((l, i) => hideAnswers(l.slice(0, take[i]).map(x => ({...exerciseOf(x.v)!, id: x.v})))).map(({id: _id, ...e}) => e as Exercise);
}
/** The stored form. title = the topics in the language of the teacher, who can change it. */
export function dailyHomework(list: Exercise[], lang: string, level: string, tr: (k: string) => string): {title: string; items: DailyItem[]; sections: DailySection[]; level: string; lang: string} {
  const topics = [...new Set(list.map(e => e.topic || ''))], items = topics.flatMap((t, k) => list.filter(e => (e.topic || '') === t).map(e => dailyItem(e, k)));
  return {title: topics.slice(0, 3).map(t => tr(topicTitle(t))).join(' · ').slice(0, 200), items, level, lang,
    sections: topics.map((t, k) => ({title: tr(topicTitle(t)), instruction: '', example: '', passage: '', topic: topicTitle(t), start: items.findIndex(i => i.block === k)}))};
}
export const hasDaily = (lang: string) => TOPICS.some(t => t.lang === lang && t.ready);
export const answerText = (e: Exercise) => e.answers.map(a => filled(e.sentence, a)).join(' · ');
