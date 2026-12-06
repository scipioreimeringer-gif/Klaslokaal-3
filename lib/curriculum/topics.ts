// v68/v100: one view on the structured grammar curricula of all six learning languages (lib/curriculum/registry.ts)
// + lesson-topic recommendations (pure, unit-tested, plain data from database queries — no AI call).
import {BY_CODE, LEGACY_OLD, PREFIX, STAGES, STRUCTURED, titleIn} from './registry.ts';
import {linkTopic} from './link.ts';
export {STAGES};

export type TopicInfo = {code: string; subject: string; level: string; stage: string; n: number; title: string; pt?: string;
  titles: Record<string, string | undefined>; target: string; ex: string[]; sub: string[]; keys: string[]; continuous: boolean};
export function topicInfo(code: string | null | undefined): TopicInfo | null {
  const t = code ? BY_CODE.get(code) : undefined;
  if (!t) return null;
  return {code: t.code, subject: t.subject, level: t.level, stage: t.stage, n: t.n, title: t.titles.nl || t.code, pt: t.subject === 'pt' ? t.titles.pt : undefined,
    titles: t.titles, target: titleIn(t, t.subject), ex: t.ex, sub: t.sub, keys: t.keys, continuous: t.level === '-'};
}
/** Prefix of the structured curriculum of a subject ('' = none: all standard goals are shown). */
export const stagedPrefix = (subject: string) => PREFIX[subject] || '';
/** Is this code a topic of the structured curriculum of that subject? */
export const isStaged = (code: string | null | undefined, subject: string) => !!code && STRUCTURED.test(code) && code.startsWith(stagedPrefix(subject) || '\u0000');
/** The structured curriculum replaces the older standard goals of that language in the view (they stay stored);
 *  own topics are always shown. Dutch/Portuguese: all older goals are hidden (v64/v68). English/Spanish/French/German
 *  (v100): only the older goals that a new topic covers are hidden; vocabulary, pronunciation and communication goals
 *  stay. Without the structured goals in the database (migration not run) nothing changes. */
export function visibleGoals<G extends {code?: string | null}>(goals: G[], subject: string): G[] {
  if (!goals.some(g => isStaged(g.code, subject))) return goals;
  const keepOld = subject !== 'nl' && subject !== 'pt';
  return goals.filter(g => !g.code || isStaged(g.code, subject) || (keepOld && !STRUCTURED.test(g.code) && !LEGACY_OLD.has(g.code)));
}
/** v100: title in the explanation (or interface) language; a teacher's own rename for this student always wins.
 *  Own topics and unknown codes keep their stored title. */
export function goalTitle(g: {code?: string | null; title: string}, override: string | null | undefined, lang: string): string {
  if (override) return override;
  const t = g.code ? BY_CODE.get(g.code) : undefined;
  return t ? titleIn(t, lang) : g.title;
}

export type RecTopic = {id: string; code?: string | null; level: string; sort: number; status: string; updated_at?: string | null; lesson_date?: string | null; hidden?: boolean};
export type Rec = {id: string; reason: 'review' | 'in_progress' | 'error' | 'repeat' | 'next'; score: number};
const LV = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
/** At most `n` recommendations for the next lesson: Extra oefenen, In ontwikkeling, topics with recent grammar
 *  mistakes (AI memory), earlier covered grammar that needs repetition (not seen for 4+ weeks), and the next topics
 *  of the learning line at or below the student's level. The teacher decides; nothing is selected automatically. */
export function recommendTopics(topics: RecTopic[], o: {level: string; errorKeys?: Set<string>; exclude?: Set<string>; now?: number}, n = 5): Rec[] {
  const now = o.now ?? Date.now(), L = Math.max(1, LV.indexOf(String(o.level || 'A1').toUpperCase())), ex = o.exclude || new Set<string>(), err = o.errorKeys || new Set<string>();
  const out: Rec[] = [];
  // v107: a mistake category also marks the ONE topic it is linked to (lib/curriculum/link.ts), e.g. "conjugation" →
  // the present-tense topic being learned, in every language (before, only identical keys matched)
  const linked = new Set([...err].map(k => linkTopic(k, topics, {level: o.level})?.id).filter((x): x is string => !!x));
  const nexts = topics.filter(t => t.status === 'not_started' && !t.hidden && t.level !== '-' && LV.indexOf(t.level) <= L && LV.indexOf(t.level) >= 0).sort((a, b) => LV.indexOf(a.level) - LV.indexOf(b.level) || a.sort - b.sort).slice(0, 2).map(t => t.id);
  for (const t of topics) {
    if (t.hidden || ex.has(t.id)) continue;
    const keys = topicInfo(t.code)?.keys || [], hasErr = keys.some(k => err.has(k)) || linked.has(t.id);
    const age = (now - Date.parse(t.lesson_date || t.updated_at || '1970-01-01')) / 86400e3;
    let r: Rec | null = null;
    if (t.status === 'review') r = {id: t.id, reason: 'review', score: 100};
    else if (t.status === 'in_progress' || t.status === 'covered') r = {id: t.id, reason: hasErr ? 'error' : 'in_progress', score: 80 + (hasErr ? 15 : 0)};
    else if (hasErr && t.status !== 'mastered') r = {id: t.id, reason: 'error', score: 75};
    else if (t.status === 'mastered' && (age > 28 || hasErr)) r = {id: t.id, reason: hasErr ? 'error' : 'repeat', score: hasErr ? 70 : 55};
    else if (nexts.includes(t.id)) r = {id: t.id, reason: 'next', score: 50 - nexts.indexOf(t.id)};
    if (r) { if (r.reason !== 'next' && LV.indexOf(t.level) > L + 1) r.score -= 30; out.push(r); }
  }
  return out.sort((a, b) => b.score - a.score).slice(0, n);
}
export const REC_LABEL: Record<Rec['reason'], string> = {review: 'Extra oefenen', in_progress: 'In ontwikkeling', error: 'Recente fouten', repeat: 'Herhaling nodig', next: 'Volgende in de leerlijn'};
