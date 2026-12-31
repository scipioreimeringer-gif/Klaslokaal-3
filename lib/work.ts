// v170: everything a student makes, in three kinds with one name, colour and icon everywhere (pure, unit-tested).
//   daily    = Dagelijkse oefeningen (set ready automatically) · homework = given by the teacher, also when AI made it
//   self     = chosen or made by the student · unknown = older games that never stored who started them: never guessed
import {firstAnswers, type AttemptRow} from './practiceResults.ts';
import {sessionDay} from './dailyDone.ts';
import type {PlayedWord} from './gameWords.ts';

export type WorkKind = 'daily' | 'homework' | 'self' | 'unknown';
export type WorkStatus = 'concept' | 'sent' | 'busy' | 'done';
export const STATUS_LABEL: Record<WorkStatus, string> = {concept: 'Concept', sent: 'Verstuurd', busy: 'Bezig', done: 'Gemaakt'};
export const GAME_LABEL: Record<string, string> = {flashcards: 'Flashcards', quiz: 'Meerkeuzequiz', typing: 'Vertaalspel', match: 'Woorden koppelen', sentence: 'Zinnen aanvullen', conjugate: 'Werkwoorden vervoegen', errors: 'Fouten verbeteren'};

export type Verdict = 'correct' | 'accent' | 'near' | 'wrong' | null;
export type SItem = {prompt?: string; given?: string; answer?: string; topic?: string | null; result?: string | null; auto?: string | null; /** the right spelling of an almost right answer */ spelling?: string};
export type Session = {id: string; kind: string; score: number; total: number; created_at: string; assignment_id: string | null; /** v252 */ duration_seconds?: number | null; details: {day?: string; by?: string; title?: string; items?: SItem[]; /** v252: what was on the cards of a game */ words?: PlayedWord[]} | null};
export type Assignment = {id: string; student_id: string; title: string; instructions: string; published_at: string | null; created_at: string; origin?: string | null; due_at?: string | null; exercises?: {title?: string; sections?: {topic?: string | null; instruction?: string; /** v243: the text the questions are about */ passage?: string}[]; items?: unknown[]} | null};
export type Submission = {id: string; assignment_id: string; answer: string; submitted_at: string; file_path: string | null; file_name: string | null; teacher_feedback: string | null; feedback_published_at: string | null};

/** Who started a practice session. Only what is stored: an older game says nothing, so it is 'unknown'. */
export function kindOf(s: Pick<Session, 'kind' | 'details'>): WorkKind {
  if (s.kind === 'daily' || s.kind === 'homework') return s.kind;
  if (s.kind === 'exercise') return 'self';                       // only the student's own exercise maker saves this kind
  return s.details?.by === 'student' ? 'self' : s.details?.by === 'daily' ? 'daily' : 'unknown';
}
export function statusOf(a: Pick<Assignment, 'published_at'>, submitted: boolean, busy: boolean): WorkStatus {
  return submitted ? 'done' : !a.published_at ? 'concept' : busy ? 'busy' : 'sent';
}

/** The title is the topic. Names the app once made up ("Huiswerk op maat") are replaced on the screen, never in the database. */
const MADE_UP = /^(huiswerk op maat|huiswerk bij de les|huiswerk|extra huiswerk)$/i;
export const topicsTitle = (topics: (string | null | undefined)[]) => [...new Set(topics.map(x => String(x || '').trim()).filter(Boolean))].slice(0, 2).join(' · ').slice(0, 200);
export function workTitle(title: string | null | undefined, sections?: {topic?: string | null}[] | null, fallback = 'Huiswerk'): string {
  const s = String(title || '').trim(); if (s && !MADE_UP.test(s)) return s;
  return topicsTitle((Array.isArray(sections) ? sections : []).map(x => x?.topic)) || fallback;
}

/* ------------------------------------------------------------------ the list */
export type Day = {day: string; score: number; total: number; at: string; games: {kind: string; score: number; total: number}[]; /** v252 */ plays: Session[]};
export type Row = {key: string; kind: WorkKind; title: string; at: string; score: number; total: number; status: WorkStatus; assignment?: Assignment; submission?: Submission; session?: Session; days?: Day[]; week?: string; rounds?: number; game?: string; /** v252: the rounds themselves */ plays?: Session[]};
const local = (d: Date) => d.toLocaleDateString('en-CA');
/** Monday of the week of a calendar day. */
export function weekOf(day: string): string { const d = new Date(day + 'T12:00:00'); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return local(d); }

export function workRows(i: {assignments: Assignment[]; submissions: Submission[]; sessions: Session[]; busy: Set<string>}): Row[] {
  const out: Row[] = [], weeks = new Map<string, Map<string, Day>>(), old = new Map<string, Row>(), games = new Map<string, Row>();
  const done = i.sessions.slice().sort((a, b) => a.created_at.localeCompare(b.created_at));
  for (const a of i.assignments) {
    if (!a.published_at && a.origin === 'ai_analysis') continue;   // v163: made automatically and never sent; stays stored
    const sub = i.submissions.filter(s => s.assignment_id === a.id).sort((x, y) => y.submitted_at.localeCompare(x.submitted_at))[0], ses = done.filter(s => s.kind === 'homework' && s.assignment_id === a.id).pop();
    const text = /Interactief gemaakt: (\d+)\/(\d+)/.exec(sub?.answer || '');
    out.push({key: 'homework:' + a.id, kind: 'homework', title: workTitle(a.title, a.exercises?.sections), at: sub?.submitted_at || a.published_at || a.created_at,
      score: sub ? ses?.score ?? Number(text?.[1] || 0) : 0, total: sub ? ses?.total ?? Number(text?.[2] || 0) : 0, status: statusOf(a, !!sub, i.busy.has(a.id)), assignment: a, submission: sub, session: ses});
  }
  for (const s of done) {
    const k = kindOf(s), day = sessionDay(s);
    if (k === 'homework') continue;
    if (k === 'daily') {
      const w = weekOf(day), m = weeks.get(w) || new Map<string, Day>(); weeks.set(w, m); const d = m.get(day) || {day, score: 0, total: 0, at: '', games: [], plays: []}; m.set(day, d);
      if (s.kind === 'daily') { if (!d.at) Object.assign(d, {score: s.score, total: s.total, at: s.created_at}); } else { d.games.push({kind: s.kind, score: s.score, total: s.total}); d.plays.push(s); }
    } else if (s.kind === 'exercise') out.push({key: 'self:' + s.id, kind: 'self', title: workTitle(s.details?.title, null, 'Eigen oefening'), at: s.created_at, score: s.score, total: s.total, status: 'done', session: s});
    else {
      // rounds of one game on one day are one line; games without a known starter are one line per week
      const map = k === 'self' ? games : old, key = k === 'self' ? 'self:' + s.kind + ':' + day : 'unknown:' + weekOf(day);
      const r = map.get(key) || {key, kind: k, title: k === 'self' ? GAME_LABEL[s.kind] || s.kind : 'Spelletjes', at: '', score: 0, total: 0, status: 'done' as const, rounds: 0, ...(k === 'self' ? {game: s.kind} : {week: weekOf(day)})};
      map.set(key, {...r, at: s.created_at, score: r.score + s.score, total: r.total + s.total, rounds: r.rounds! + 1, plays: [...(r.plays || []), s]});
    }
  }
  out.push(...games.values(), ...old.values());
  for (const [w, m] of weeks) {
    const days = [...m.values()].filter(d => d.at).sort((a, b) => b.day.localeCompare(a.day)); if (!days.length) continue;   // only finished sets
    out.push({key: 'daily:' + w, kind: 'daily', title: 'Dagelijkse oefeningen', week: w, at: days[0].at, score: days.reduce((n, d) => n + d.score, 0), total: days.reduce((n, d) => n + d.total, 0), status: 'done', days});
  }
  const open = (r: Row) => (r.status === 'done' ? 1 : 0);
  return out.sort((a, b) => open(a) - open(b) || b.at.localeCompare(a.at));
}

/** ?werk=… of a notification → the row that must open (and the day inside a week). */
export function findRow(rows: Row[], ref: string | null | undefined): {key: string; day?: string} | null {
  const [k, id] = String(ref || '').split(':'); if (!id) return null;
  if (k === 'daily') { const r = rows.find(x => x.kind === 'daily' && x.week === weekOf(id)); return r ? {key: r.key, day: id} : null; }
  if (k === 'game') { const [game, day] = id.split('_'), r = rows.find(x => x.key === `self:${game}:${day}`); return r ? {key: r.key} : null; }
  const r = rows.find(x => x.key === k + ':' + id); return r ? {key: r.key} : null;
}

/** Mistakes first, then almost right and not checked, then right; the original number stays. */
const RANK = (v: Verdict) => (v === 'wrong' ? 0 : v === null ? 1 : v === 'near' || v === 'accent' ? 2 : 3);
export const wrongFirst = <T extends {verdict: Verdict; n: number}>(list: T[]): T[] => list.slice().sort((a, b) => RANK(a.verdict) - RANK(b.verdict) || a.n - b.n);
/** A stored practice result as one of the three results on the screen. */
export const attemptVerdict = (r: string): Verdict => (r === 'near' ? 'near' : r === 'wrong' || r === 'unknown' || r === 'self_again' ? 'wrong' : 'correct');

/* ------------------------------------------------------------------ per topic, last 14 days */
export const DAYS = 14, MIN_ANSWERS = 5, GOOD_ENOUGH = 0.7, MAX_ADVICE = 2, MAX_ACTIVE = 3;
export type Goal = {id: string; code: string | null; title: string};
export type TopicScore = {key: string; topic: string; goal: string | null; word: boolean; answered: number; wrong: number; pct: number; enough: boolean; often: string[]};
type Ans = {topic: string; key: string | null; word: boolean; ok: boolean; correct: string};
const n = (s: string | null | undefined) => String(s || '').toLowerCase().replace(/[.,!?;:"“”'’()]/g, '').replace(/\s+/g, ' ').trim();

export function topicScores(attempts: AttemptRow[], sessions: Session[], goals: Goal[], now = Date.now()): TopicScore[] {
  const from = now - DAYS * 864e5, list: Ans[] = [];
  for (const r of firstAnswers(attempts)) if (Date.parse(r.created_at) >= from) {
    const word = r.item_kind === 'word'; if (!word && !r.topic && !r.topic_key) continue;
    list.push({topic: word ? 'Woordenschat' : r.topic || '', key: word ? null : r.topic_key, word, ok: attemptVerdict(r.result) !== 'wrong', correct: r.correct || ''});
  }
  for (const s of sessions) if ((s.kind === 'homework' || s.kind === 'exercise') && Date.parse(s.created_at) >= from)
    for (const it of s.details?.items || []) if (it.topic && it.result) list.push({topic: it.topic, key: null, word: n(it.topic) === 'woordenschat', ok: it.result !== 'wrong', correct: it.answer || ''});
  const by = new Map<string, {goal: Goal | null; rows: Ans[]}>();
  for (const a of list) {
    const goal = a.word ? null : goals.find(g => a.key && (g.code === a.key || g.id === a.key)) || goals.find(g => n(g.title) === n(a.topic)) || null, key = a.word ? 'word' : goal?.id || n(a.topic) || a.key || '';
    if (!key) continue; const x = by.get(key) || {goal, rows: []}; x.rows.push(a); by.set(key, x);
  }
  return [...by].map(([key, {goal, rows}]) => {
    const wrong = rows.filter(r => !r.ok), count = new Map<string, number>();
    for (const w of wrong) { const c = n(w.correct); if (c && c.split(' ').length <= 2) count.set(c, (count.get(c) || 0) + 1); }
    return {key, topic: goal?.title || rows[0].topic || key, goal: goal?.id || null, word: rows[0].word, answered: rows.length, wrong: wrong.length, pct: Math.round((rows.length - wrong.length) / rows.length * 100), enough: rows.length >= MIN_ANSWERS,
      often: [...count].sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0])};
  }).sort((a, b) => a.pct - b.pct || b.answered - a.answered);
}
/** Grammar with at least 5 answers and less than 70% right, the weakest first. */
export const advice = (t: TopicScore[]) => t.filter(x => !x.word && x.enough && (x.answered - x.wrong) / x.answered < GOOD_ENOUGH).slice(0, MAX_ADVICE);
export const hasEnough = (t: TopicScore[]) => t.some(x => !x.word && x.enough);

/** Switch a topic on in the daily exercises; null = there are already 3 (or more) and one has to go first. */
export function withTopic(active: string[], add: string, drop?: string): string[] | null {
  if (active.includes(add)) return active;
  const rest = active.filter(x => x !== drop); if (!drop && rest.length >= MAX_ACTIVE) return null;
  return [...rest, add];
}
