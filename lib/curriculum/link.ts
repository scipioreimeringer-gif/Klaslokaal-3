// v107: the ONE link between what happened in lessons and practice (mistake categories, covered topics, memory
// patterns) and a concrete topic of the learning line (curriculum_goals with a structured code, all six languages).
// Pure and deterministic (no AI, no database): the same input always gives the same topic, so lesson analysis,
// homework, the daily challenge, lesson-topic recommendations and the learning profile all agree.
// Example: Portuguese "Nós faz o jantar" → "Nós fazemos" = category "Werkwoordsvervoeging" (key conjugation) →
// ptbr-a1-05 "Presente: verbos regulares" (or the irregular-verb topic when that is the one being learned).
// The link only ever points at a topic that is being learned, known, or at/near the student's level — never at
// grammar far above the level (that stays "later", as in the analysis).
import {BY_CODE} from './registry.ts';

/** Mistake / memory category key (lib/analysis/core.ts categoryKey) → learning-line topic keys (registry KEY_RULES),
 *  best match first. A key that is itself a topic key always matches itself first. */
export const KEY_MAP: Record<string, string[]> = {
  conjugation: ['conjugation', 'present_tense', 'agreement', 'irregular_verbs'],
  present_tense: ['present_tense', 'conjugation'],
  past_tense: ['past_tense', 'perfect'],
  auxiliary: ['auxiliary', 'perfect', 'past_tense'],
  participle: ['participle', 'perfect', 'past_tense'],
  inversion: ['inversion', 'word_order', 'questions'],
  word_order: ['word_order', 'inversion', 'subordinate_clause'],
  subordinate_clause: ['subordinate_clause', 'relative_clause', 'word_order', 'conjunctions'],
  sentence_structure: ['sentence_structure', 'word_order'],
  articles: ['articles', 'gender'],
  gender: ['gender', 'agreement', 'articles'],
  adjectives: ['adjectives', 'agreement'],
  agreement: ['agreement', 'gender', 'adjectives'],
  plural: ['plural'],
  prepositions: ['prepositions', 'contractions', 'regencia'],
  separable_verbs: ['separable_verbs'],
  ser_estar: ['ser_estar'],
  subjunctive: ['subjunctive'],
  pronouns: ['pronouns', 'object_pronouns', 'possessives'],
  object_pronouns: ['object_pronouns', 'pronouns'],
  modal_verbs: ['modal_verbs'],
  negation: ['negation'],
  questions: ['questions'],
  future: ['future'],
  conditional: ['conditional'],
  reflexive: ['reflexive'],
  comparison: ['comparison'],
  relative_clause: ['relative_clause', 'relative_pronoun', 'subordinate_clause'],
  passive: ['passive'],
  infinitive: ['infinitive'],
  connectors: ['connectors', 'conjunctions'],
};
/** Words in a topic title that make it the better match for a key (e.g. German auxiliary → "Perfekt with haben and sein"). */
const TITLE_HINT: Record<string, RegExp> = {
  auxiliary: /haben and sein|avoir and être|hebben|zijn|auxiliar|perfect|perfekt|passé composé/i,
  participle: /particip/i,
  conjugation: /regular|irregular|present/i,
  articles: /article/i,
  gender: /gender|masculine|feminine/i,
};
/** Wrong words and pronunciation are vocabulary/sound work (word bank, flashcards), not a grammar topic. */
const NO_LINK = new Set(['word_choice', 'pronunciation', 'spelling']);
const LV = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const li = (l: string | null | undefined) => { const i = LV.indexOf(String(l || '').toUpperCase()); return i < 0 ? 1 : Math.max(1, i); };

export type LinkGoal = {id: string; code?: string | null; level: string; status?: string | null; hidden?: boolean | null; sort?: number};
export const keysFor = (key: string) => [...new Set([key, ...(KEY_MAP[key] || [])])];

/** The best learning-line topic for a mistake/memory category key, or null when nothing fits reliably.
 *  Score: how well the topic keys match (earlier = better), the topic being learned (in development / extra practice /
 *  covered) or known (mastered), a lesson topic of today, closeness to the student's level (lower first on a tie). */
export function linkTopic<G extends LinkGoal>(key: string | null | undefined, goals: G[], o: {level?: string | null; today?: Set<string>} = {}): G | null {
  if (!key || NO_LINK.has(key) || /^x_/.test(key) && !KEY_MAP[key]) return null;
  const want = keysFor(key), L = li(o.level), hint = TITLE_HINT[key];
  let best: G | null = null, bestScore = -Infinity;
  for (const g of goals) {
    if (g.hidden || !g.code) continue;
    const t = BY_CODE.get(g.code); if (!t || !t.keys.length) continue;
    const at = want.findIndex(k => t.keys.includes(k)); if (at < 0) continue;
    const st = g.status || 'not_started', gl = t.level === '-' ? L : li(g.level || t.level);
    const learning = st === 'in_progress' || st === 'covered' || st === 'review';
    if (st === 'not_started' && gl > L + 1) continue;                 // far above the level: "later", never linked
    if (st === 'not_started' && t.level === '-') continue;            // an ongoing line only once the teacher uses it
    let s = 10 - at * 2 + (t.keys[0] === want[at] ? 1 : 0);
    if (hint && hint.test(t.titles.en || '')) s += 2;
    s += learning ? 6 : st === 'mastered' ? 3 : 0;
    if (t.level === '-') s -= 3;                                       // a concrete topic being learned comes first
    if (o.today?.has(g.id)) s += 8;
    s += gl <= L ? 1.5 - (L - gl) * 0.4 : -2 * (gl - L);
    s -= (g.sort ?? t.n) / 1e5;                                        // stable tie-break: earlier in the line
    if (s > bestScore) { bestScore = s; best = g; }
  }
  return best;
}
