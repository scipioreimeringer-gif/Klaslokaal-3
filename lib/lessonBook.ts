// v175: the lessons of the learner (v231: in the agenda) in three groups (pure, unit-tested): planned, done and cancelled. A done lesson is a
// registered lesson (card) or a past lesson of the agenda without one (withoutClass in lib/stats: the same rule as every count).
import type {LessonCard} from './lessonCards.ts';
import {topicsTitle} from './work.ts';
import {withoutClass} from './stats.ts';

export type Planned = {id: string; starts_at: string; ends_at: string; status: string};
export type BookGoal = {lesson_date: string; title: string};
export type BookHw = {id: string; lesson_id: string | null; analysis_id: string | null; submitted: boolean; checked: boolean; title?: string; due_at?: string | null; /** only what the teacher shared */ feedback?: string; feedbackAt?: string};
export type HwState = 'open' | 'handed' | 'checked' | null;
export type DoneLesson<C extends LessonCard = LessonCard> = {key: string; date: string; startedAt: string | null; minutes: number | null; card: C | null; title: string; topic: string; words: number; homework: HwState; summary: string};
export type Book<C extends LessonCard = LessonCard> = {upcoming: (Planned & {title: string})[]; done: DoneLesson<C>[]; cancelled: (Planned & {title: string})[]};

type Doc = {version?: number; covered?: {label?: string}[]; summary?: string; report?: {summary?: string} | null};
/** The report counts only when the learner may see it (published). */
const docOf = (c: LessonCard | null): Doc | null => (c?.status === 'approved' && c.analysis?.final && typeof c.analysis.final === 'object' ? c.analysis.final as Doc : null);
/** v231: which lesson page belongs to which lesson of the agenda (linked first, then one per lesson of that day, the rule of
 *  withoutClass). `loose` = lessons that were never in the agenda: the calendar shows them on their own day. */
export function pairLessons<C extends LessonCard>(book: Book<C>, agenda: Planned[], dayOf: (iso: string) => string): {of: Map<string, DoneLesson<C>>; loose: DoneLesson<C>[]} {
  const of = new Map<string, DoneLesson<C>>(), free: DoneLesson<C>[] = [], ids = new Set(agenda.map(l => l.id)), off = new Set([...book.upcoming, ...book.cancelled].map(l => l.id));
  for (const x of [...book.done].reverse()) {
    const id = x.card ? x.card.lessonId : x.key.slice(5);
    if (id && ids.has(id) && !of.has(id)) of.set(id, x); else free.push(x);
  }
  for (const l of [...agenda].sort((a, b) => a.starts_at.localeCompare(b.starts_at))) {
    if (of.has(l.id) || off.has(l.id)) continue;
    const i = free.findIndex(x => x.date === dayOf(l.starts_at) && !(x.card?.lessonId && ids.has(x.card.lessonId))); if (i >= 0) of.set(l.id, free.splice(i, 1)[0]);
  }
  return {of, loose: free};
}
/** At most two sentences, cut at a word. */
export function shortText(s: string | null | undefined, max = 220): string {
  const x = String(s || '').replace(/\s+/g, ' ').trim(), m = /^(.+?[.!?])(\s+.+?[.!?])?(?=\s|$)/.exec(x), out = m ? m[0].trim() : x;
  return out.length > max ? out.slice(0, max).replace(/\s+\S*$/, '') + '…' : out;
}
/** All homework of one lesson together: one thing open = open; checked only when everything is checked. */
export function homeworkState(list: BookHw[]): HwState {
  return !list.length ? null : list.some(h => !h.submitted) ? 'open' : list.every(h => h.checked) ? 'checked' : 'handed';
}
/** v177: the homework that belongs to one lesson (planned lesson or its report). */
export const homeworkOf = <H extends Pick<BookHw, 'lesson_id' | 'analysis_id'>>(list: H[], lesson: string | null, analysis: string | null): H[] => list.filter(h => (!!lesson && h.lesson_id === lesson) || (!!analysis && h.analysis_id === analysis));
/** v177: words are kept per day. With two lessons on one day, a word that is known to be from the other lesson is left out. */
export const wordsOfLesson = <W extends {lesson_id?: string | null}>(rows: W[], lesson: string | null, shared: boolean): W[] => shared && lesson ? rows.filter(w => !w.lesson_id || w.lesson_id === lesson) : rows;
export function lessonBook<C extends LessonCard>(i: {cards: C[]; agenda: Planned[]; goals: BookGoal[]; homework: BookHw[]; words: Map<string, number>; now: number; dayOf: (iso: string) => string}): Book<C> {
  const topics = (day: string) => i.goals.filter(g => g.lesson_date === day).map(g => g.title), titled = (l: Planned) => ({...l, title: topicsTitle(topics(i.dayOf(l.starts_at)))});
  const hw = (lesson: string | null, analysis: string | null) => homeworkState(homeworkOf(i.homework, lesson, analysis));
  const out: Book<C> = {upcoming: [], done: [], cancelled: []}, past: Planned[] = [];
  for (const c of i.cards) {
    // the topics the teacher planned come first; otherwise what the published report says was treated
    const doc = docOf(c), own = topics(c.date), list = own.length ? own : (doc?.covered || []).map(x => x.label || ''), plan = i.agenda.find(l => l.id === c.lessonId);
    out.done.push({key: c.key, date: c.date, startedAt: plan?.starts_at || c.startedAt, minutes: c.minutes, card: c, title: topicsTitle(list), topic: list.find(x => x.trim()) || '', words: i.words.get(c.date) ?? c.words, homework: hw(c.lessonId, c.analysis?.id || null), summary: shortText(doc?.report?.summary || doc?.summary)});
  }
  for (const l of i.agenda) {
    if (l.status === 'cancelled' || l.status === 'no_show') { out.cancelled.push(titled(l)); continue; }
    if (l.status === 'scheduled' && Date.parse(l.ends_at) > i.now) { out.upcoming.push(titled(l)); continue; }
    past.push(l);
  }
  for (const l of withoutClass(past, i.cards.map(c => ({day: c.date, lesson: c.lessonId})), l => i.dayOf(l.starts_at))) {
    const day = i.dayOf(l.starts_at);
    out.done.push({key: 'plan-' + l.id, date: day, startedAt: l.starts_at, minutes: Math.round((Date.parse(l.ends_at) - Date.parse(l.starts_at)) / 60000), card: null, title: topicsTitle(topics(day)), topic: topics(day)[0] || '', words: i.words.get(day) || 0, homework: hw(l.id, null), summary: ''});
  }
  out.upcoming.sort((a, b) => a.starts_at.localeCompare(b.starts_at)); out.cancelled.sort((a, b) => b.starts_at.localeCompare(a.starts_at));
  out.done.sort((a, b) => b.date.localeCompare(a.date) || (b.startedAt || '').localeCompare(a.startedAt || '') || (b.card?.number || 0) - (a.card?.number || 0));
  return out;
}
