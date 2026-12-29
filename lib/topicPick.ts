// v220 (owner): the teacher puts recommended grammar in the daily exercises, also when no topic scores badly yet.
// Pure and unit-tested; from stored answers and published lesson reports only (no AI).
import {topicOf} from './wordex/mistakes.ts';
import {LEVELS, TOPICS, type TopicCode} from './wordex/topics.ts';
import {GOOD_ENOUGH, MIN_ANSWERS, type TopicScore} from './work.ts';

/** How many topics the card recommends together: weak scores first, then these. */
export const MAX_SUGGEST = 3;
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
export const topicLevel = (level: string | null | undefined) => LEVELS.find(l => String(level || '').toUpperCase().startsWith(l)) || (/^C/i.test(String(level || '')) ? 'C1' : 'A1');
/** The topic of the daily exercises that belongs to a name from homework or the learning line ("Hoofdzin: werkwoord op plaats 2" → Inversie). */
export function dailyTopic(title: string, lang: string): TopicCode | null {
  const exact = TOPICS.find(x => x.lang === lang && x.ready && same(x.title, title)); if (exact) return exact.code;
  if (lang === 'nl' && /werkwoord op (plaats|plek) (2|twee)/i.test(title)) return 'nl-inversion';
  const c = topicOf({original: '', corrected: '', category: title, category_key: ''}, lang);
  return c && TOPICS.some(x => x.code === c && x.lang === lang && x.ready) ? c : null;
}
export type Suggestion = {id: string; count?: number; original?: string; corrected?: string; level?: string};
/** Mistakes from the lessons first, then topics of the learner's level (and after those the next level) that are not practised well already. */
export function suggestDaily(o: {lang: string; level?: string | null; active: string[]; focus: {topic: string; count: number; original: string; corrected: string}[]; scores: TopicScore[]; skip?: string[]}, n = MAX_SUGGEST): Suggestion[] {
  const from = LEVELS.indexOf(topicLevel(o.level)), no = new Set([...o.active, ...(o.skip || [])]), out: Suggestion[] = [];
  const good = new Set(o.scores.filter(s => !s.word && s.answered >= MIN_ANSWERS && s.pct >= GOOD_ENOUGH * 100).map(s => dailyTopic(s.topic, o.lang)));
  const add = (s: Suggestion) => { if (out.length < n && !no.has(s.id)) { no.add(s.id); out.push(s); } };
  for (const f of o.focus) if (TOPICS.some(x => x.code === f.topic && x.lang === o.lang && x.ready)) add({id: f.topic, count: f.count, original: f.original, corrected: f.corrected});
  for (const l of LEVELS.slice(from, from + 2)) for (const x of TOPICS) if (x.lang === o.lang && x.ready && x.level === l && !good.has(x.code)) add({id: x.code, level: l});
  return out;
}
