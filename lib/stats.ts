import {t} from './i18n.ts';
// Pure dashboard statistics, computed ONLY from stored rows. No imports so
// Node can unit-test it directly. Nothing here invents or estimates values.

export type LessonLike = {student_id: string; lesson_date: string; words?: unknown};
export type Point = {key: string; label: string; value: number};

const MONTHS_NL = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];

/** The last `n` calendar months ending with the month of `now`, as YYYY-MM keys. */
export function lastMonths(n: number, now = new Date()): {key: string; label: string}[] {
  const out: {key: string; label: string}[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const key = d.toISOString().slice(0, 7);
    out.push({key, label: MONTHS_NL[d.getUTCMonth()] + (d.getUTCMonth() === 0 ? ' ' + String(d.getUTCFullYear()).slice(2) : '')});
  }
  return out;
}

const wordCount = (w: unknown) => (Array.isArray(w) ? w.length : 0);

/** Number of lessons per month for the last n months. */
export function lessonsPerMonth(lessons: LessonLike[], n = 6, now = new Date()): Point[] {
  return lastMonths(n, now).map(m => ({...m, value: lessons.filter(l => l.lesson_date.startsWith(m.key)).length}));
}

/** New words recorded per month for the last n months. */
export function wordsPerMonth(lessons: LessonLike[], n = 6, now = new Date()): Point[] {
  return lastMonths(n, now).map(m => ({...m, value: lessons.filter(l => l.lesson_date.startsWith(m.key)).reduce((s, l) => s + wordCount(l.words), 0)}));
}

/** Running total of words (all lessons before the window are included in the first point). */
export function cumulativeWords(lessons: LessonLike[], n = 6, now = new Date()): Point[] {
  const months = lastMonths(n, now);
  const first = months[0].key;
  let total = lessons.filter(l => l.lesson_date.slice(0, 7) < first).reduce((s, l) => s + wordCount(l.words), 0);
  return wordsPerMonth(lessons, n, now).map(p => ({...p, value: (total += p.value)}));
}

/** Homework: published assignments vs. those with at least one submission. */
export function homeworkProgress(assignments: {id: string; published_at: string | null}[], submissions: {assignment_id: string}[]) {
  const published = assignments.filter(a => a.published_at);
  const done = new Set(submissions.map(s => s.assignment_id));
  const submitted = published.filter(a => done.has(a.id)).length;
  return {published: published.length, submitted, open: published.length - submitted, pct: published.length ? Math.round((submitted / published.length) * 100) : null};
}

/** Lessons grouped by a label (subject, student name …), largest first; empty labels become "Overig". */
export function groupCount(lessons: LessonLike[], labelOf: (studentId: string) => string, limit = 6): Point[] {
  const m = new Map<string, number>();
  for (const l of lessons) {
    const k = (labelOf(l.student_id) || '').trim() || t('Overig');
    m.set(k, (m.get(k) || 0) + 1);
  }
  const sorted = Array.from(m.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const head = sorted.slice(0, limit).map(([k, v]) => ({key: k, label: k, value: v}));
  const rest = sorted.slice(limit).reduce((s, [, v]) => s + v, 0);
  if (rest) head.push({key: '__other', label: t('Overig'), value: rest});
  return head;
}

/** Active students: distinct students with a lesson in the last `days` days. */
export function activeStudents(lessons: LessonLike[], days = 30, now = new Date()) {
  const from = new Date(now.getTime() - days * 86400000).toISOString().slice(0, 10);
  return new Set(lessons.filter(l => l.lesson_date >= from).map(l => l.student_id)).size;
}

export const isEmptySeries = (p: Point[]) => p.every(x => x.value === 0);

/** v43: a registered lesson (joint presence ≥ threshold) from lesson_sessions. */
export type SessionLike = {id: string; student_id: string; lesson_date: string; started_at: string; ended_at?: string; joint_seconds: number; registered_at: string | null; lesson_id?: string | null; recording_id?: string | null; language?: string | null; planned_seconds?: number};
/** Lesson-day rows (notes/words/homework) written before v43 count as history; from then on only real joint presence counts. */
export const LEGACY_UNTIL = '2026-11-19';
export type MergedLesson = LessonLike & {session?: SessionLike; legacy?: boolean};

/**
 * v43: the lessons that count, without double counting:
 * - every registered session is one lesson (two separate lessons on one day = two);
 * - the words of a lesson day (lesson_entries) are attached once, to the last lesson of that day;
 * - an old lesson day (≤ LEGACY_UNTIL) without a registered session still counts as one lesson;
 * - a lesson day after that without joint presence (teacher alone, only notes) does not count.
 * `sessions === null` = migration v43 not run yet → the old behaviour (one lesson per lesson day).
 */
export function mergeLessons(entries: LessonLike[], sessions: SessionLike[] | null): MergedLesson[] {
  if (!sessions) return entries.map(e => ({...e, legacy: true}));
  const reg = sessions.filter(s => s.registered_at).sort((a, b) => (a.started_at < b.started_at ? -1 : 1));
  const byDay = new Map<string, LessonLike>(entries.map(e => [e.student_id + '|' + e.lesson_date, e]));
  const lastOfDay = new Map<string, string>();
  for (const s of reg) lastOfDay.set(s.student_id + '|' + s.lesson_date, s.id);
  const out: MergedLesson[] = reg.map(s => {
    const k = s.student_id + '|' + s.lesson_date, e = byDay.get(k);
    return {student_id: s.student_id, lesson_date: s.lesson_date, words: lastOfDay.get(k) === s.id && e ? e.words : [], session: s};
  });
  for (const e of entries) if (e.lesson_date <= LEGACY_UNTIL && !lastOfDay.has(e.student_id + '|' + e.lesson_date)) out.push({...e, legacy: true});
  return out.sort((a, b) => (a.lesson_date < b.lesson_date ? -1 : a.lesson_date > b.lesson_date ? 1 : (a.session?.started_at || '') < (b.session?.started_at || '') ? -1 : 1));
}

/** Distinct words a student really has (personal word list), never counted twice across lessons. */
export function distinctWords(vocab: {student_id: string; term?: string | null}[]): number {
  return new Set(vocab.map(v => v.student_id + '|' + String(v.term || '').trim().toLowerCase()).filter(k => !k.endsWith('|'))).size;
}

/** v144 (owner): lessons given = lessons in the agenda that are over (not cancelled, nobody missing), recorded or not, plus
 *  classroom lessons that are not in the agenda. v212: one rule for every place that counts lessons (the learner's language page,
 *  Voortgang, the teacher's page, and lib/lessonBook for the list): a classroom lesson and an agenda lesson of the same day are one
 *  lesson, but a second agenda lesson on that day counts too. The time is the length in the agenda (v151). */
export type AgendaLike = {id?: string; student_id: string; starts_at: string; ends_at: string; status: string};
type InClass = LessonLike & {session?: {joint_seconds: number; planned_seconds?: number; lesson_id?: string | null}};
export const isOver = (l: {status: string; ends_at: string}, now = Date.now()) => l.status === 'completed' || l.status === 'scheduled' && Date.parse(l.ends_at) <= now;
/** The agenda lessons that have no classroom lesson of their own: linked ones first, then one per classroom lesson of that day. */
export function withoutClass<A extends {id?: string}>(agenda: A[], classes: {day: string; lesson?: string | null}[], dayOf: (l: A) => string): A[] {
  const ids = new Set(agenda.map(l => l.id).filter(Boolean)), linked = new Set(classes.map(c => c.lesson).filter(x => x && ids.has(x))), free = new Map<string, number>();
  for (const c of classes) if (!c.lesson || !ids.has(c.lesson)) free.set(c.day, (free.get(c.day) || 0) + 1);
  return agenda.filter(l => { if (l.id && linked.has(l.id)) return false; const d = dayOf(l), n = free.get(d) || 0; if (n) free.set(d, n - 1); return !n; });
}
export function lessonsGiven(agenda: AgendaLike[], classroom: InClass[], now = Date.now()): InClass[] {
  const day = (iso: string) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const extra = withoutClass(agenda.filter(l => isOver(l, now)), classroom.map(l => ({day: l.student_id + '|' + l.lesson_date, lesson: l.session?.lesson_id})), l => l.student_id + '|' + day(l.starts_at));
  return [...classroom, ...extra.map(l => ({student_id: l.student_id, lesson_date: day(l.starts_at), session: {joint_seconds: 0, planned_seconds: Math.max(0, Math.round((Date.parse(l.ends_at) - Date.parse(l.starts_at)) / 1000))}}))].sort((a, b) => a.lesson_date.localeCompare(b.lesson_date));
}

/** v151 (owner): the time of a lesson = its length in the agenda; never the measured minutes or the overtime. A session belongs
 *  to the lesson it is linked to, else to the lesson of that student it started in (from half an hour before). A second session of
 *  the same lesson (left and came back) adds nothing. Without a lesson in the agenda `planned_seconds` stays empty. */
export type AgendaTime = AgendaLike & {id?: string};
type Timed = {student_id: string; started_at: string; joint_seconds: number; registered_at?: string | null; lesson_id?: string | null; planned_seconds?: number};
export function withPlanned<T extends Timed>(sessions: T[], agenda: AgendaTime[]): (T & {planned_seconds?: number})[] {
  const used = new Set<AgendaTime>(), planned = new Map<T, number>();
  const rank = (s: T) => (s.lesson_id ? 2 : 0) + (s.registered_at ? 1 : 0);
  for (const s of [...sessions].sort((a, b) => rank(b) - rank(a) || b.joint_seconds - a.joint_seconds)) {
    const at = Date.parse(s.started_at);
    const l = (s.lesson_id && agenda.find(x => x.id === s.lesson_id)) || agenda.find(x => x.student_id === s.student_id && x.status !== 'cancelled' && at >= Date.parse(x.starts_at) - 30 * 60e3 && at < Date.parse(x.ends_at));
    if (l) { planned.set(s, used.has(l) ? 0 : Math.round((Date.parse(l.ends_at) - Date.parse(l.starts_at)) / 1000)); used.add(l); }
  }
  return sessions.map(s => planned.has(s) ? {...s, planned_seconds: planned.get(s)} : s);
}
/** Lesson time: the length in the agenda; only a lesson that was never in the agenda falls back to the time together. */
export const lessonSeconds = (s?: {joint_seconds: number; planned_seconds?: number} | null) => s ? s.planned_seconds ?? s.joint_seconds ?? 0 : 0;
/** The given lessons since `from`, one by one: every lesson in the agenda that is over, plus classroom lessons that were never planned. */
export type GivenItem = {key: string; student_id: string; starts_at: string; seconds: number; lesson?: string};
export function givenItems(agenda: AgendaTime[], sessions: Timed[], from: number, now = Date.now()): GivenItem[] {
  const done = agenda.filter(l => Date.parse(l.starts_at) >= from && (l.status === 'completed' || l.status === 'scheduled' && Date.parse(l.ends_at) <= now));
  const extra = withPlanned(sessions, agenda).filter(s => s.planned_seconds === undefined && s.joint_seconds >= 120 && Date.parse(s.started_at) >= from);
  return [...done.map((l, i) => ({key: 'l' + (l.id || i), student_id: l.student_id, starts_at: l.starts_at, seconds: (Date.parse(l.ends_at) - Date.parse(l.starts_at)) / 1000, lesson: l.id})),
    ...extra.map((s, i) => ({key: 's' + i, student_id: s.student_id, starts_at: s.started_at, seconds: s.joint_seconds}))];
}
export function givenTime(agenda: AgendaTime[], sessions: Timed[], from: number, now = Date.now()): {minutes: number; lessons: number; students: string[]} {
  const l = givenItems(agenda, sessions, from, now);
  return {minutes: Math.round(l.reduce((n, x) => n + x.seconds, 0) / 60), lessons: l.length, students: [...new Set(l.map(x => x.student_id))]};
}
