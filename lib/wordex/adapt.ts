// v254 (owner, 31 December 2026): "die leerling heb ik A2 gezet. Dan wil ik dat er A2 oefeningen zijn, en gebaseerd op hoeveel goed en
// fout ze doet misschien wat niveautjes terug. Niet helemaal terug". The level the teacher chose is where the sentences come from.
// Goes a topic wrong too often, then part of its sentences is one level easier (or has choices when the topic has no easier level)
// until it goes well again. The level of the learner itself never changes here: the app only advises the teacher. Pure, no AI.
import {normAnswer} from '../answers.ts';
import {bankFor, levelOfVariant} from './bank.ts';
import {judge, type Exercise} from './check.ts';
import {hash} from './plan.ts';
import {LEVELS, TOPICS, type TopicCode} from './topics.ts';

/** One answer of the daily exercises, the newest first. level = the level of the sentence, when it is known. */
export type Result = {topic: string; ok: boolean; day: string; level?: string | null};
export const LOOK_BACK = 21, LAST = 6, MIN_SEEN = 3, BACK_UP = 3, AUTO_TOPICS = 2;
const atLevel = (l: string | null | undefined) => { const s = String(l || 'A1').toUpperCase(); return Math.max(0, /^C/.test(s) ? 4 : LEVELS.findIndex(x => s.startsWith(x))); };
export const levelName = (l: string | null | undefined) => LEVELS[atLevel(l)];

/** Is this topic too hard now? At least three answers, and half or more of the last six wrong. Three right in a row = back to the own level. */
export function isHard(results: Result[], topic: string): boolean {
  const last = results.filter(r => r.topic === topic).slice(0, LAST), right = last.filter(r => r.ok).length;
  if (last.length < MIN_SEEN || last.slice(0, BACK_UP).every(r => r.ok)) return false;
  return right * 2 <= last.length;
}
export type TopicPlan = {topic: TopicCode; /** the level of its sentences, and the easier one (one step, never more) */ own: string; low: string | null; hard: boolean};
export function planTopic(topic: TopicCode, level: string, results: Result[]): TopicPlan {
  const levels = [...new Set(bankFor(topic, level).map(b => b.level))].sort((a, b) => atLevel(b) - atLevel(a)), own = levels[0] || levelName(level);
  return {topic, own, low: levels.find(l => atLevel(l) === atLevel(own) - 1) || null, hard: isHard(results, topic)};
}
/** How many sentences of each level: two of the three easier while it is hard, so that the own level stays in sight. */
export const share = (p: Pick<TopicPlan, 'hard' | 'low'>, n: number) => { const low = p.hard && p.low ? Math.min(n - 1, Math.ceil(n * 0.6)) : 0; return {low, own: n - low}; };

/** The teacher chose no grammar: two topics of the learner's level. A hard one or one from the lesson first, but never twice such a one;
 *  then what was begun, what is new, and at last what went well the longest ago. */
export function autoTopics(o: {lang: string; level: string; results: Result[]; focus?: string[]; seed: string}, n = AUTO_TOPICS): TopicCode[] {
  const list = TOPICS.filter(t => t.lang === o.lang && t.ready && t.level === levelName(o.level) && bankFor(t.code, t.level).length >= LAST /* enough for two days */).map(t => { const r = o.results.filter(x => x.topic === t.code); return {code: t.code, seen: r.length, last: r[0]?.day || '', hard: isHard(o.results, t.code), said: !!o.focus?.includes(t.code) && r.length < LAST, h: hash(t.code + o.seed)}; });
  const by = (a: typeof list[number], b: typeof list[number]) => a.last.localeCompare(b.last) || a.h - b.h;
  const need = [...list.filter(t => t.hard).sort(by), ...list.filter(t => !t.hard && t.said).sort(by)].slice(0, 1);
  const rest = list.filter(t => !need.includes(t)), begun = rest.filter(t => !t.hard && t.seen > 0 && t.seen < LAST).sort((a, b) => b.last.localeCompare(a.last) || a.h - b.h), fresh = rest.filter(t => !t.seen).sort(by), old = rest.filter(t => t.seen >= LAST || t.hard).sort(by);
  return [...need, ...begun, ...fresh, ...old].slice(0, n).map(t => t.code);
}

/** Exactly the wanted number of each level; is there too little of one level, then the other fills it. */
export function takeMix<T extends {variant?: string}>(items: T[], p: TopicPlan, n: number, pick: (list: T[], n: number) => T[]): T[] {
  const want = share(p, n), is = (l: string | null) => items.filter(e => levelOfVariant(e.variant) === l), out = [...(want.low ? pick(is(p.low), want.low) : []), ...pick(is(p.own), want.own)];
  if (out.length < n) out.push(...pick(items.filter(e => !out.includes(e)), n - out.length));
  return out;
}

/** The same sentence with less to do: choose instead of type (or two choices instead of more). null = this one stays as it is. */
export function withChoices<T extends Exercise>(e: T): T | null {
  if ((e.sentence.match(/___/g) || []).length !== 1 || e.answers.some(a => a.length !== 1) || e.form === 'order') return null;
  const right = e.answers[0][0], wrong = [...new Set(e.options.length ? e.options : e.forms)].filter(f => f && f !== '–' && normAnswer(f) !== normAnswer(right) && judge([f], {...e, letter: ''}) === 'wrong');
  // forms that look like the answer say most about the rule ("was" next to "waren")
  const near = (f: string) => { let i = 0; while (i < f.length && f[i] === right[i]) i++; return i - Math.abs(f.length - right.length) / 10; };
  const pick = e.options.length ? wrong.sort((a, b) => hash(a + e.sentence) - hash(b + e.sentence)).slice(0, 1) : wrong.sort((a, b) => near(b) - near(a) || hash(a) - hash(b)).slice(0, 2);
  if (!pick.length || e.options.length === 2) return null;
  const options = [right, ...pick].sort((a, b) => hash(a + e.sentence) - hash(b + e.sentence));
  return {...e, form: 'choice', options, instruction: e.options.length ? e.instruction : 'Kies de juiste vorm'};
}
/** A hard topic without an easier level: two of its sentences get choices. */
export function easier<T extends Exercise>(items: T[], p: TopicPlan): T[] {
  if (!p.hard || p.low) return items; let left = Math.min(items.length - 1, Math.ceil(items.length * 0.6));
  return items.map(e => { const x = left > 0 ? withChoices(e) : null; if (x) left--; return x || e; });
}

/* ---- what the learner and the teacher read ---- */
export type After = {topic: string; right: number; total: number; text: string; /** easier sentences next time */ hard: boolean};
/** At the end of the day, per topic: how it went and what happens next. before = the answers of earlier days. */
export function feedbackOf(before: Result[], today: {topic: string; oks: boolean[]}[]): After[] {
  return today.filter(x => x.oks.length).map(({topic, oks}) => {
    const was = isHard(before, topic), hard = isHard([...oks.map(ok => ({topic, ok, day: ''})).reverse(), ...before], topic), right = oks.filter(Boolean).length;
    return {topic, right, total: oks.length, hard, text: hard ? was ? 'Dit is nog lastig. De makkelijkere oefeningen blijven er nog even bij.' : 'Dit was nog lastig. De volgende keer komen er makkelijkere oefeningen bij.'
      : was ? 'Goed gedaan! De volgende keer weer helemaal op je eigen niveau.' : right === oks.length ? 'Dit gaat goed.' : 'Goed op weg. Dit komt nog een keer terug.'};
  });
}
export const ENOUGH = 20, READY = 0.9, HEAVY = 0.4;
/** For the teacher: the last twenty answers to sentences of the learner's own level. Too few → only how many there are. */
export function levelAdvice(results: Result[], level: string): {level: string; seen: number; right: number; advice: 'up' | 'down' | null; to: string | null; hard: {topic: string; wrong: number; seen: number}[]} {
  const own = levelName(level), at = atLevel(level), last = results.filter(r => r.level === own).slice(0, ENOUGH), right = last.filter(r => r.ok).length, full = last.length >= ENOUGH;
  const advice = full && right >= ENOUGH * READY && at < LEVELS.length - 1 ? 'up' as const : full && right <= ENOUGH * HEAVY && at > 0 ? 'down' as const : null;
  const hard = [...new Set(results.map(r => r.topic))].filter(t => isHard(results, t)).map(topic => { const l = results.filter(r => r.topic === topic).slice(0, LAST); return {topic, seen: l.length, wrong: l.filter(r => !r.ok).length}; });
  return {level: own, seen: last.length, right, advice, to: advice === 'up' ? LEVELS[at + 1] : advice === 'down' ? LEVELS[at - 1] : null, hard};
}
