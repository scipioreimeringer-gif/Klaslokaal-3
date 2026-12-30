// v237 (owner, 30 December 2026): "kijk naar hoe de grammatica daarop ingebouwd kan worden … kijk naar de grammaticale fouten die er
// worden gemaakt". After an own mistake from the lesson comes one good, fixed sentence about the same rule: the learner uses the rule
// in another sentence. Only checked sentences (bank.ts), so no AI and one clear answer. Pure.
import {normAnswer} from '../answers.ts';
import {validItem, type TItem} from '../practice.ts';
import {bankFor, saidIn, startsAbove, toExercise} from './bank.ts';
import type {Exercise} from './check.ts';
import {hash} from './plan.ts';
import {topicTitle, TOPICS, type TopicCode} from './topics.ts';

export type RuleItem = TItem & {exact?: boolean; wrong?: string[]; /** a sentence about the rule of the mistake before it */ rule: true; /** what to do, and the tense or number that is asked (interface texts) */ ask: string; tags: string[]};
/** A fixed sentence for the round where everything is typed; null when it can't be asked there (two gaps, "no article"). */
export function ruleItem(e: Exercise, lang: string): RuleItem | null {
  if ((e.sentence.match(/___/g) || []).length !== 1 || e.answers.some(a => a.length !== 1 || !a[0] || a[0] === '–')) return null;
  const other = (e.extra?.near || []).filter(x => x.a.length === 1), answers = [...new Set([...e.answers.map(a => a[0]), ...other.filter(x => x.k === 'end' || x.k === 'word').map(x => x.a[0])])];
  const wrong = [...new Set([...e.options, ...e.forms, ...other.map(x => x.a[0])])].filter(x => !answers.some(a => normAnswer(a) === normAnswer(x))), key = `gr:${lang}:${e.variant}`;
  const it: RuleItem = {key, itemKey: key, prompt: e.sentence, hint: e.options.length ? e.options.join(' / ') + (e.cue ? ` (${e.cue})` : '') : e.cue, answers, notes: e.notes, source: 'bank', label: topicTitle(e.topic), rule: true, ask: e.instruction, tags: e.hints, exact: true, ...(wrong.length ? {wrong} : {})};
  return validItem(it) ? it : null;   // "___?" with nothing around it
}
/** Sentences about this rule at the learner's level, the one that looks like the mistake first. Nothing when the rule is above the level. */
function sentencesFor(topic: TopicCode, said: string, lang: string, level: string, seed: number): RuleItem[] {
  if (!TOPICS.some(t => t.code === topic && t.lang === lang && t.ready) || startsAbove(topic, level)) return [];
  return bankFor(topic, level).map(b => ({b, r: saidIn(b, [said]) ? 0 : 1, h: hash(b.nr + '|' + seed)})).sort((x, y) => x.r - y.r || x.h - y.h).map(x => ruleItem(toExercise(x.b), lang)).filter((x): x is RuleItem => !!x);
}
/** The mistakes in the same order, each followed by a sentence about its rule. topics = the rule per mistake (its key). */
export function withRule(items: TItem[], topics: Map<string, TopicCode | undefined>, lang: string, level: string, seed: number): TItem[] {
  const used = new Set<string>();
  return items.flatMap(x => {
    const topic = x.source === 'own' ? topics.get(x.key) : undefined, next = topic && sentencesFor(topic, x.answers[0], lang, level, seed).find(s => !used.has(s.key)); if (!next) return [x];
    used.add(next.key); return [x, next];
  });
}
/** The last round of the day: own mistakes (at most n), each with its sentence; not a sentence that is asked in another round today. */
export function mistakeRound<T extends {key: string; source: string; rule?: boolean}>(items: T[], n: number, today: string[] = []): T[] {
  const out: T[] = []; let own = 0, on = false;
  for (const x of items) { if (x.source === 'own') { on = own < n; if (on) { own++; out.push(x); } } else if (x.rule && on && !today.some(v => x.key.endsWith(':' + v))) out.push(x); }
  return out;
}
