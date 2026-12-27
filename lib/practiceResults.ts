// v106: the teacher's "Oefenresultaten" — pure statistics over STORED practice only (practice_attempts, practice_sessions,
// vocab_items, practice_items). No AI, no estimates: a number appears only when it was measured, and a topic with too
// little data says so. Official learning-line statuses are shown, never changed.
import {wordState, knowsActive, knowsPassive, dueAt, type SrsWord} from './wordSelect.ts';

export type AttemptRow = {created_at: string; day: string; source: string; item_kind: string; ref: string | null; vocab_id: string | null; topic: string | null; topic_key: string | null;
  qtype: string | null; direction: string | null; prompt: string | null; answer: string | null; answer2: string | null; correct: string | null; accepted: string[] | null; result: string;
  hint: string | null; explanation: string | null; seconds: number | null};
export type SessionRow = {created_at: string; kind: string; score: number; total: number; duration_seconds?: number | null; details?: {day?: string} | null};
export type ItemRow = {item_key: string; kind: string; label: string; correct_count: number; wrong_count: number; last_practiced_at: string | null};
export type GoalRow = {id: string; code: string | null; title: string; level: string; sort: number; status?: string | null};
export type VocabR = SrsWord & {translation?: string};

const D = 86400e3;
export const MIN_DATA = 5; // fewer answers on a topic = "te weinig gegevens"
const FIRST_OK = new Set(['correct', 'near', 'self_known']);   // v170: near = right, with a small spelling slip
const SECOND_OK = new Set(['correct', 'near', 'self_known', 'second', 'other']);
const n = (s: string | null | undefined) => String(s || '').toLowerCase().replace(/[.,!?;:"“”'’¿¡]/g, '').replace(/\s+/g, ' ').trim();
const pct = (a: number, b: number) => (b ? Math.round(a / b * 100) : null);

/** One counted answer per item, exercise and day: a card that comes back in the same round, or a second wrong click in
 *  the matching game, does not count twice (the first answer is what the student knew). Rows: newest first. */
export function firstAnswers(rows: AttemptRow[]): AttemptRow[] {
  const seen = new Set<string>(), out: AttemptRow[] = [];
  for (const r of rows.slice().sort((a, b) => a.created_at.localeCompare(b.created_at))) {
    const k = r.source + '|' + (r.ref || r.vocab_id || n(r.prompt)) + '|' + (r.direction || '') + '|' + r.day;
    if (seen.has(k)) continue; seen.add(k); out.push(r);
  }
  return out;
}
export function rates(rows: AttemptRow[]) {
  const c = rows.filter(r => FIRST_OK.has(r.result)).length, c2 = rows.filter(r => SECOND_OK.has(r.result)).length;
  return {answered: rows.length, first: pct(c, rows.length), second: pct(c2, rows.length), unknown: rows.filter(r => r.result === 'unknown').length};
}

function weeks(nw: number, now: number) {
  const d = new Date(now), k = (d.getDay() + 6) % 7, w0 = new Date(d.getFullYear(), d.getMonth(), d.getDate() - k).getTime();
  return Array.from({length: nw}, (_, i) => { const t = w0 - (nw - 1 - i) * 7 * D, x = new Date(t); return {start: t, key: x.toISOString().slice(0, 10), label: x.getDate() + '/' + (x.getMonth() + 1)}; });
}

export type TopicStat = {key: string; topic: string; goal: {code: string | null; title: string; level: string; status: string | null} | null; answered: number; first: number | null; second: number | null;
  unknown: number; last: string; trend: 'up' | 'down' | 'flat' | null; recurring: {given: string; correct: string; n: number}[]; enough: boolean; attention: boolean; good: boolean};

export function topicStats(rows: AttemptRow[], goals: GoalRow[], now = Date.now()): TopicStat[] {
  const byCode = new Map(goals.filter(g => g.code).map(g => [g.code!, g])), byId = new Map(goals.map(g => [g.id, g])), byTitle = new Map(goals.map(g => [n(g.title), g]));
  const groups = new Map<string, AttemptRow[]>();
  for (const r of rows) if (r.item_kind !== 'word' && (r.topic || r.topic_key)) { const k = r.topic_key || n(r.topic); groups.set(k, [...(groups.get(k) || []), r]); }
  const out: TopicStat[] = [];
  for (const [key, list] of groups) {
    const g = byCode.get(key) || byId.get(key) || byTitle.get(n(list[0].topic)) || null;
    const all = rates(list), recent = list.filter(r => now - Date.parse(r.created_at) < 14 * D), older = list.filter(r => now - Date.parse(r.created_at) >= 14 * D);
    const a = rates(recent), b = rates(older);
    const trend = a.answered >= 3 && b.answered >= 3 && a.first !== null && b.first !== null ? (a.first - b.first >= 10 ? 'up' : b.first - a.first >= 10 ? 'down' : 'flat') : null;
    const wrong = new Map<string, {given: string; correct: string; n: number}>();
    for (const r of list) if (!FIRST_OK.has(r.result) && r.answer && r.result !== 'unknown') { const k = n(r.answer) + '→' + n(r.correct); const x = wrong.get(k) || {given: r.answer, correct: r.correct || '', n: 0}; x.n++; wrong.set(k, x); }
    const enough = all.answered >= MIN_DATA;
    out.push({key, topic: g?.title || list[0].topic || key, goal: g ? {code: g.code, title: g.title, level: g.level, status: g.status || null} : null, answered: all.answered, first: all.first, second: all.second,
      unknown: all.unknown, last: list.map(r => r.created_at).sort().pop() || '', trend, recurring: [...wrong.values()].filter(x => x.n >= 2).sort((x, y) => y.n - x.n).slice(0, 3),
      enough, attention: enough && ((all.first ?? 100) < 60 || trend === 'down'), good: enough && (all.first ?? 0) >= 80});
  }
  // the language's own learning line first (level, then its order), then free topics by amount of practice
  const sortOf = (t: TopicStat) => { const g = t.goal ? goals.find(x => x.code === t.goal!.code && x.title === t.goal!.title) : null; return g ? g.sort : 1e9; };
  return out.sort((a, b) => sortOf(a) - sortOf(b) || b.answered - a.answered);
}

export function vocabSummary(v: VocabR[], now = Date.now()) {
  const st = v.map(w => wordState(w, now));
  const practised = v.filter(w => !!w.last_practiced_at);
  return {total: v.length, new: st.filter(s => s === 'new').length, known: st.filter(s => s === 'known').length, difficult: st.filter(s => s === 'difficult').length, mastered: st.filter(s => s === 'mastered').length,
    dueSoon: practised.filter(w => dueAt(w, 'passive') <= now + 3 * D).length, passive: v.filter(knowsPassive).length, active: v.filter(knowsActive).length,
    hard: v.map((w, i) => ({w, s: st[i]})).filter(x => x.s === 'difficult').sort((a, b) => (b.w.wrong_count || 0) - (a.w.wrong_count || 0) || (b.w.lapses || 0) - (a.w.lapses || 0)).slice(0, 12)
      .map(x => ({term: x.w.term, translation: x.w.translation || '', wrong: x.w.wrong_count || 0, correct: x.w.correct_count || 0}))};
}

export function practiceResults(i: {attempts: AttemptRow[]; sessions: SessionRow[]; vocab: VocabR[]; goals: GoalRow[]; items: ItemRow[]}, now = Date.now()) {
  const counted = firstAnswers(i.attempts);
  const within = (days: number) => counted.filter(r => now - Date.parse(r.created_at) < days * D);
  const games = i.sessions.filter(s => !['daily', 'homework', 'exercise'].includes(s.kind));
  const daily = i.sessions.filter(s => s.kind === 'daily');
  const tests = i.sessions.filter(s => s.kind === 'homework' || s.kind === 'exercise').slice(0, 8).map(s => ({date: s.created_at, kind: s.kind, score: s.score, total: s.total, pct: pct(s.score, s.total)}));
  // practice time: measured game rounds + measured seconds of daily-challenge answers (each answer counts at most 5 minutes)
  const secs = i.sessions.reduce((a, s) => a + Math.max(0, s.duration_seconds || 0), 0) + i.attempts.filter(r => r.source === 'daily').reduce((a, r) => a + Math.min(300, Math.max(0, r.seconds || 0)), 0);
  const w = weeks(12, now);
  const perWeek = w.map((x, k) => { const rows = counted.filter(r => { const t = Date.parse(r.created_at); return t >= x.start && t < (w[k + 1]?.start ?? Infinity); }); const rr = rates(rows); return {key: x.key, label: x.label, value: rr.first ?? 0, answered: rr.answered}; });
  const topics = topicStats(counted, i.goals, now);
  const topTopics = topics.slice().sort((a, b) => b.answered - a.answered).slice(0, 5).map(t => ({topic: t.topic, answered: t.answered}));
  const voc = vocabSummary(i.vocab, now);
  const focus = [...topics.filter(t => t.attention).sort((a, b) => (a.first ?? 0) - (b.first ?? 0)).slice(0, 4).map(t => ({kind: 'grammar' as const, topic: t.topic, first: t.first, answered: t.answered}))];
  // older practice from before v106 (only totals per label; no dates are invented)
  const known = new Set(topics.map(t => n(t.topic)));
  const legacy = [...i.items.filter(x => x.kind !== 'homework' && x.label && !known.has(n(x.label))).reduce((m, x) => { const e = m.get(x.label) || {label: x.label, correct: 0, wrong: 0}; e.correct += x.correct_count; e.wrong += x.wrong_count; m.set(x.label, e); return m; }, new Map<string, {label: string; correct: number; wrong: number}>()).values()]
    .filter(x => x.correct + x.wrong > 0).sort((a, b) => b.wrong - a.wrong).slice(0, 8);
  const errors = i.attempts.filter(r => !FIRST_OK.has(r.result)).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 200);
  return {overview: {exercises: games.length, daily: new Set(daily.map(s => s.details?.day || s.created_at.slice(0, 10))).size, tests, minutes: Math.round(secs / 60), ...rates(counted),
      trend: {d7: rates(within(7)), d30: rates(within(30)), d90: rates(within(90))}, perWeek, topTopics, focus, since: i.attempts.length ? i.attempts.map(r => r.created_at).sort()[0] : null},
    topics, vocab: voc, legacy, errors};
}
export type PracticeResults = ReturnType<typeof practiceResults>;
