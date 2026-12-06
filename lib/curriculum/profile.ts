// v107: the continuous learning profile per student and learning language — pure, derived from data that is already
// stored (never a second copy, no AI): per learning-line topic it keeps three things APART:
//   covered   = treated in lessons (AI memory "topic" patterns of published reports, linked to the topic)
//   practised = answered in exercises (daily challenge, games: practice_items "gr:tp:<code|id>")
//   official  = the teacher's status (In ontwikkeling / Extra oefenen / Beheerst) — only the teacher sets it
// plus mistakes from lessons linked to the topic and ONE recommendation (lib/curriculum/topics.ts recommendTopics).
// A recommendation is advice for the teacher; it never changes a status.
import {linkTopic, type LinkGoal} from './link.ts';
import {recommendTopics, type Rec} from './topics.ts';

export type MemLite = {kind: string; key: string; label: string; lessons_seen: number; clean_lessons: number; last_seen: string | null; last_clean: string | null; hidden?: boolean | null};
export type ItemLite = {item_key: string; correct_count: number; wrong_count: number; last_practiced_at?: string | null};
export type ProfileGoal = LinkGoal & {sort: number; updated_at?: string | null; lesson_date?: string | null};
export type TopicProfile = {
  covered: {lessons: number; last: string | null} | null;
  practised: {answers: number; pct: number; last: string | null; enough: boolean} | null;
  errors: {key: string; label: string; lessons: number; last_clean: string | null}[];
  advice: Rec['reason'] | null;
};
/** Fewer answers than this = the percentage is shown but not judged. */
export const PRACTICE_MIN = 5;

export function learningProfile(goals: ProfileGoal[], mem: MemLite[], items: ItemLite[], o: {level: string; now?: number}): Map<string, TopicProfile> {
  const out = new Map<string, TopicProfile>();
  const get = (id: string) => { let p = out.get(id); if (!p) { p = {covered: null, practised: null, errors: [], advice: null}; out.set(id, p); } return p; };
  const vis = goals.filter(g => !g.hidden);
  for (const m of mem) {
    if (m.hidden) continue;
    const g = linkTopic(m.key, vis, {level: o.level}); if (!g) continue;
    const p = get(g.id);
    if (m.kind === 'topic') {
      const n = m.lessons_seen + m.clean_lessons, last = m.last_seen;
      p.covered = {lessons: (p.covered?.lessons || 0) + n, last: [p.covered?.last, last].filter(Boolean).sort().pop() || null};
    } else if (m.kind === 'error' && m.lessons_seen > 0) p.errors.push({key: m.key, label: m.label, lessons: m.lessons_seen, last_clean: m.last_clean});
  }
  const byKey = new Map<string, ProfileGoal>();
  for (const g of goals) { byKey.set(g.id, g); if (g.code) byKey.set(g.code, g); }
  for (const it of items) {
    if (!it.item_key.startsWith('gr:tp:')) continue;
    const g = byKey.get(it.item_key.slice(6)); if (!g) continue;
    const p = get(g.id), prev = p.practised;
    const c = it.correct_count + (prev ? Math.round(prev.answers * prev.pct / 100) : 0), n = it.correct_count + it.wrong_count + (prev?.answers || 0);
    if (!n) continue;
    p.practised = {answers: n, pct: Math.round(c / n * 100), last: [prev?.last, it.last_practiced_at].filter(Boolean).sort().pop() || null, enough: n >= PRACTICE_MIN};
  }
  const errIds = new Set([...out].filter(([, p]) => p.errors.length).map(([id]) => id));
  const recs = recommendTopics(vis.map(g => ({id: g.id, code: g.code, level: g.level, sort: g.sort, status: g.status || 'not_started', updated_at: g.updated_at, lesson_date: g.lesson_date, hidden: !!g.hidden})),
    {level: o.level, errorKeys: new Set(mem.filter(m => !m.hidden && m.kind === 'error' && m.lessons_seen > 0).map(m => m.key)), now: o.now}, 8);
  for (const r of recs) get(r.id).advice = r.reason;
  // practice that keeps going wrong is a reason to practise more, even without lesson mistakes (advice only)
  for (const [id, p] of out) if (!p.advice && p.practised?.enough && p.practised.pct < 60 && !errIds.has(id) && byKey.get(id)?.status !== 'not_started') p.advice = 'review';
  return out;
}
