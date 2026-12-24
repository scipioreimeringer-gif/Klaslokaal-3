// v145 (owner): three ways to choose the grammar of the daily practice — the app chooses (as before), together, or the
// teacher chooses. Pure and unit-tested; words and the student's own mistakes always stay in the day.
import {pickBank, type BankRow, type Target} from './dailyAi.ts';

export type GrammarMode = 'ai' | 'mix' | 'teacher';
export type GrammarRow = {mode: GrammarMode; goal_ids: string[]; note: string; updated_at: string};
export const MAX_GRAMMAR = 5;
export type GrammarPlan = {mode: GrammarMode; /** all chosen topic keys */ keys: Set<string>; /** the chosen topics of this day */ today: Target[];
  /** places in the day for chosen topics, and questions per topic */ own: number; per: number; want: {topic: number; error: number; review: number}; note: string; since: string};
const keyOf = (x: {id: string | null; code: string | null}) => (x.code || x.id)!;

export function grammarPlan(row: GrammarRow | null | undefined, goals: {id: string; code: string | null; title: string; level: string}[], day: string, base: {topic: number; error: number; review: number}): GrammarPlan {
  const chosen: Target[] = !row || row.mode === 'ai' ? [] : row.goal_ids.map(id => goals.find(g => g.id === id)).filter((g): g is NonNullable<typeof g> => !!g).map(g => ({id: g.id, code: g.code, title: g.title, level: g.level}));
  if (!row || !chosen.length) return {mode: 'ai', keys: new Set(), today: [], own: 0, per: 1, want: base, note: '', since: ''};
  const only = row.mode === 'teacher', own = only ? 5 : chosen.length === 1 ? 2 : 3, err = Math.min(3, base.error); // v147: own mistakes stay in every mode
  // more topics than places: they take turns, day by day
  const start = Math.floor(Date.parse(day) / 86400e3) * own % chosen.length, turn = [...chosen.slice(start), ...chosen.slice(0, start)].slice(0, own);
  return {mode: row.mode, keys: new Set(chosen.map(keyOf)), today: turn, own, per: Math.ceil(own / turn.length), want: only ? {topic: own, error: 2, review: 0} : {...base, error: err, topic: base.topic + base.error - err}, note: row.note || '', since: row.note ? row.updated_at : ''};
}
type Row = BankRow & {created_at?: string | null};
const usable = (rows: Row[], key: string, p: GrammarPlan) => rows.filter(r => r.source === 'topic' && (r.topic_key || r.topic) === key && (!p.since || !r.created_at || Date.parse(r.created_at) >= Date.parse(p.since)));
/** Chosen topics without enough questions in the bank (questions made before the current wish do not count). */
export const missingOwn = (rows: Row[], p: GrammarPlan, day: string, right: Set<string>) =>
  p.today.filter(t => pickBank(usable(rows, keyOf(t), p), {topic: p.per, error: 0, review: 0}, day, new Set(), right, p.per).length < p.per);
/** The questions about the chosen topics, one topic after the other; older questions only when there are too few. */
export function pickOwn(rows: Row[], p: GrammarPlan, day: string, right: Set<string>): BankRow[] {
  const out: BankRow[] = [];
  for (const q of [p, {...p, since: ''}]) {
    const lists = p.today.map(t => pickBank(usable(rows, keyOf(t), q), {topic: p.own, error: 0, review: 0}, day, new Set(), right, p.own).filter(r => !out.some(o => o.id === r.id)));
    for (let i = 0; i < p.own; i++) for (const l of lists) if (l[i] && out.length < p.own) out.push(l[i]);
  }
  return out;
}
