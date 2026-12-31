// v255 (owner): practise from the learning line. The learner clicks a point ("Bijzinnen") and gets several kinds of games about it, with
// other sentences every time; the teacher sees how it goes per point. Only the checked fixed sentences of the daily exercises (bank.ts):
// no AI, no costs. Pure and unit-tested; the screens are components/LinePractice.tsx and components/LineResults.tsx.
import {normAnswer, plainAnswer} from '../answers.ts';
import {firstAnswers, type AttemptRow} from '../practiceResults.ts';
import type {PracticeSource} from '../practiceLog.ts';
import {BANK, bankFor, toExercise} from './bank.ts';
import {filled, judge, type Exercise, type Mark} from './check.ts';
import {ALSO_FINE, MEANT} from './gameBank.ts';
import {hash} from './plan.ts';
import {LEVELS, TOPICS, type Topic} from './topics.ts';

export type LineKind = 'choose' | 'judge' | 'fill' | 'build' | 'fix' | 'listen' | 'speed';
export type RoundKind = LineKind | 'mix';
export const LINE_KINDS: LineKind[] = ['choose', 'judge', 'fill', 'build', 'fix', 'listen', 'speed'];
export const ROUND = 8, SPEED_SECONDS = 60, SPEED_MAX = 40;
/** The sources that the database knows (v106.sql); never 'daily', so the level of the daily exercises stays as it is. */
export const SOURCE: Record<LineKind, PracticeSource> = {choose: 'quiz', judge: 'quiz', speed: 'quiz', fill: 'sentence', build: 'sentence', listen: 'sentence', fix: 'errors'};
export type LineQ = {kind: LineKind; e: Exercise; /** choose and speed: what can be tapped */ options?: string[]; /** judge and fix: the word or the end of the sentence that is shown */ shown?: string; /** judge: is what is shown right? */ ok?: boolean; /** build: the words */ tiles?: string[]; /** fill, for a word: its first letter */ letter?: string};

export const lineTopics = (lang: string): Topic[] => TOPICS.filter(t => t.lang === lang && t.ready);
export const nrOf = (variant: string) => Number(variant.replace('vast-', ''));
export const refOf = (e: Exercise) => 'wx:' + e.variant;

/** Dutch topics of which I read every sentence with the wrong word in it: it is wrong Dutch, whatever the learner thinks of. "Ik kom, want …"
 *  instead of "maar" is not here: that sentence can be fine. English, Spanish and French: read before for the games (gameBank.ts). */
const NL_WRONG = new Set(['article', 'demonstrative', 'negation', 'reflexive', 'relative', 'progressive', 'doubleinf', 'passiveperf', 'participial', 'nominal', 'dtspelling', 'modalperf', 'pairs', 'agreement', 'letting', 'verbprep', 'relwhat', 'collocation'].map(x => 'nl-' + x));
const SKIP_WRONG = new Set([519, 649, 650, 666, 673, 767, 854, 12201, 12203, 12208, 12294, 12295, 12305]);
const gaps = (e: Exercise) => e.sentence.split('___').length - 1, single = (e: Exercise) => gaps(e) === 1;
/** One choice for a sentence with two gaps reads "nodigt … uit". */
export const joined = (a: string[]) => a.join(' … ');
export const parted = (s: string) => s.split(' … ');
const low = (s: string) => s.toLowerCase();
/** How much two forms look alike: the first letters that are the same, and the length. */
const apart = (a: string, b: string) => { const x = plainAnswer(a), y = plainAnswer(b); let i = 0; while (i < x.length && x[i] === y[i]) i++; return Math.max(x.length, y.length) - i; };

/** The orders that are always wrong: "Morgen ik koop …", "… omdat ik heb hoofdpijn", "om te melk kopen". */
function wrongOrders(e: Exercise): string[] {
  const right = e.answers[0][0], w = right.split(' '), last = [...w.slice(1), w[0]].join(' ');
  switch (e.topic) {
    case 'nl-placeorder': case 'nl-midfield': case 'nl-ask': return w.length > 2 ? [last] : [];   // the verb at the end of a main clause or a question
    case 'nl-infinitive': { const i = w.lastIndexOf('te'), om = w[0] === 'om' ? 1 : 0, no = w.filter((_, n) => n !== i); return i < 0 ? [] : [[...no.slice(0, om), 'te', ...no.slice(om)], [...no, 'te'], no].map(x => x.join(' ')); }
    case 'de-inversion': return /^(ich|wir|es|man|er|sie|du|ihr)$/.test(w[1]) ? [[w[1], w[0], ...w.slice(2)].join(' ')] : [];
  }
  const b = BANK.find(x => 'vast-' + x.nr === e.variant); if (!b) return [];
  if (b.topic === 'nl-inversion') { const rest = right.slice(w[0].length + b.subject.length + 2); return [`${b.subject} ${w[0]} ${rest}`, `${b.subject} ${rest} ${w[0]}`]; }
  const verb = w[w.length - 1], rest = right.slice(b.subject.length + 1, -verb.length - 1); return [`${b.subject} ${verb} ${rest}`, `${verb} ${b.subject} ${rest}`];
}
/** The forms outside Dutch are made by rules and some do not exist ("eatd"): only what stands somewhere in the checked sentences is shown. */
const SEEN = new Map<string, Set<string>>();
function seen(lang: string): Set<string> {
  if (!SEEN.has(lang)) SEEN.set(lang, new Set(lineTopics(lang).flatMap(t => bankFor(t.code, 'C2').map(toExercise)).flatMap(e => [filled(e.sentence, e.answers[0]), ...e.answers.map(a => a[0]), ...e.options, e.cue]).flatMap(x => low(x).split(/[^\p{L}\p{M}'’-]+/u))));
  return SEEN.get(lang)!;
}
/** Wrong words for this gap: never one that is good Dutch as well (near), or that only misses an accent. */
export function wrongFor(e: Exercise): string[] {
  if (gaps(e) === 2 && e.form === 'conjugate') { const right = e.answers.map(joined), out = e.forms.map(f => f.split(' ')).filter(f => f.length === 2).map(joined); return [...new Set(out)].filter(w => !right.includes(w) && judge(parted(w), e) === 'wrong').slice(0, 4); }
  if (!single(e)) return [];
  if (e.form === 'order') return wrongOrders(e).filter(w => judge([w], e) === 'wrong');
  const right = e.answers.map(a => a[0]), lang = String(e.topic).slice(0, 2), words = (x: string) => x.split(/[ -]/).length;
  const all = e.options.length ? e.options : [...e.forms, ...(e.form === 'inflect' ? [e.cue] : [])].filter(f => lang === 'nl' || words(f) === words(right[0]) && low(f)[0] === low(right[0])[0] && seen(lang).has(low(f)));
  const out = [...new Set(all)].filter(w => w && w !== '–' && !right.some(r => plainAnswer(r) === plainAnswer(w)) && !(e.extra?.near || []).some(n => normAnswer(n.a.join(' ')) === normAnswer(w)));
  return e.options.length ? out : out.sort((a, b) => apart(a, right[0]) - apart(b, right[0]) || a.localeCompare(b)).slice(0, 4);
}
/** May a wrong word stand in the sentence as a mistake that everybody sees? */
export function clearlyWrong(e: Exercise): boolean {
  const topic = String(e.topic), lang = topic.slice(0, 2), nr = nrOf(e.variant);
  if (!e.options.length) return true;
  if (e.answers.some(a => a[0] === '–') || ALSO_FINE.has(nr) || SKIP_WRONG.has(nr)) return false;
  return lang === 'nl' ? NL_WRONG.has(topic) : ['en', 'es', 'fr'].includes(lang) && !MEANT.test(topic);
}
export function kindsOf(e: Exercise): LineKind[] {
  const out: LineKind[] = [], wrong = wrongFor(e), noWord = e.answers[0].some(a => a === '–');
  if (e.options.length > 1 || wrong.length) out.push('choose', 'speed');
  if (wrong.length && clearlyWrong(e)) { out.push('judge'); if (e.form === 'conjugate' || e.form === 'inflect') out.push('fix'); }
  if (!e.options.length || e.options.length && single(e) && !noWord && [...e.answers[0][0]].length >= 4 && !/\s/.test(e.answers[0][0])) out.push('fill');
  if (e.form === 'order') out.push('build');
  if (!noWord) out.push('listen');
  return LINE_KINDS.filter(k => out.includes(k));
}
/** Every sentence of a topic, the own level first and the harder ones last. */
export function lineBank(topic: string, level: string): Exercise[] {
  const own = bankFor(topic, level), nrs = new Set(own.map(b => b.nr));
  return [...own, ...bankFor(topic, 'C2').filter(b => !nrs.has(b.nr)).reverse()].map(toExercise);
}
/** The kinds of games for a topic: at least three sentences each. voice = this device can read the language aloud. */
export function topicKinds(topic: string, voice: boolean): LineKind[] {
  const n = new Map<LineKind, number>(); for (const e of lineBank(topic, 'C2')) for (const k of kindsOf(e)) n.set(k, (n.get(k) || 0) + 1);
  return LINE_KINDS.filter(k => (n.get(k) || 0) >= (k === 'speed' ? 8 : 3) && (k !== 'listen' || voice));
}
const mix = <T,>(list: T[], seed: string, key: (x: T) => string): T[] => list.map((x, i) => ({x, h: hash(seed + '|' + i + '|' + key(x))})).sort((a, b) => a.h - b.h).map(o => o.x);

export function makeQ(kind: LineKind, e: Exercise, seed: string): LineQ {
  const wrong = wrongFor(e), right = joined(e.answers[0]), id = seed + e.variant;
  if (kind === 'choose' || kind === 'speed') return {kind, e, options: mix(e.options.length ? [...e.options] : [right, ...wrong.slice(0, 3)], id, x => x)};
  if (kind === 'judge') { const ok = hash(id + '?') % 2 === 0; return {kind, e, ok, shown: ok ? right : wrong[hash(id) % wrong.length]}; }
  if (kind === 'fix') return {kind, e, shown: wrong[hash(id) % wrong.length]};
  if (kind === 'build' || kind === 'listen' && e.form === 'order') { const w = right.split(' '); let t = mix(w, id, x => x); for (let i = 1; i < 9 && t.join(' ') === right; i++) t = mix(w, id + i, x => x); return {kind, e, tiles: t}; }
  return {kind, e, ...(kind === 'fill' && e.options.length ? {letter: [...right][0]} : {})};
}
/** What the learner did with a sentence before. */
export type Past = {ref: string; at: string; ok: boolean; kind: string};
/** One round. First sentences that were never asked, then the ones that went wrong, then what was longest ago; in a mixed round every
 *  sentence comes as another kind than last time, and the kinds take turns. */
export function makeRound(o: {topic: string; level: string; kind: RoundKind; past: Past[]; voice: boolean; seed: string; size?: number}): LineQ[] {
  const last = new Map<string, Past>(); for (const p of o.past) { const x = last.get(p.ref); if (!x || p.at > x.at) last.set(p.ref, p); }
  const kinds = o.kind === 'mix' ? topicKinds(o.topic, o.voice).filter(k => k !== 'speed') : [o.kind], size = o.size || (o.kind === 'speed' ? SPEED_MAX : ROUND);
  const rank = (e: Exercise) => { const p = last.get(refOf(e)); return !p ? '0' : (p.ok ? '2' : '1') + p.at; };
  const list = lineBank(o.topic, o.level).filter(e => kindsOf(e).some(k => kinds.includes(k))).map((e, i) => ({e, r: rank(e), i: Math.floor(i / 6), h: hash(o.seed + e.variant)}))
    .sort((a, b) => (a.r < b.r ? -1 : a.r > b.r ? 1 : a.i - b.i || a.h - b.h)).slice(0, size).map(x => x.e);
  const used = new Map<LineKind, number>(), turn = mix(kinds, o.seed, k => k);
  return mix(list, o.seed + 'x', e => e.variant).map(e => {
    const can = turn.filter(k => kindsOf(e).includes(k)), before = last.get(refOf(e))?.kind, free = can.length > 1 ? can.filter(k => 'line:' + k !== before) : can;
    const k = free.sort((a, b) => (used.get(a) || 0) - (used.get(b) || 0))[0]; used.set(k, (used.get(k) || 0) + 1); return makeQ(k, e, o.seed);
  });
}
/** The sentence with the shown word in it, for the screen and for the stored answer. */
export const lineText = (q: LineQ) => filled(q.e.sentence, q.kind === 'judge' || q.kind === 'fix' ? parted(q.shown!) : q.e.answers[0]);

/** typo, near and letter do not count: the learner tries again. */
export function checkLine(q: LineQ, given: string[]): Mark | 'letter' {
  const m = judge(given, q.e); if (m !== 'wrong' || q.kind !== 'fill' && q.kind !== 'listen' || !q.e.options.length) return m;
  const said = plainAnswer(given.join(' ')), right = plainAnswer(q.e.answers[0][0]); if (q.e.options.some(o => plainAnswer(o) === said)) return 'wrong';
  if (said === right) return 'typo'; if (q.letter && said[0] !== plainAnswer(q.letter)) return 'letter';
  return right.length > 3 && slips(said, right) <= 1 ? 'typo' : 'wrong';
}
/** How many letters are wrong, missing or too many. */
function slips(a: string, b: string): number {
  let row = Array.from({length: b.length + 1}, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; }
  return row[b.length];
}

/* ------------------------------------------------------------------ how it goes */
export type State = 'none' | 'few' | 'weak' | 'fair' | 'good';
export const STATE_LABEL: Record<State, string> = {none: 'Nog niet geoefend', few: 'Net begonnen', weak: 'Extra oefenen', fair: 'Gaat steeds beter', good: 'Gaat goed'};
export type LineStat = {code: string; answered: number; /** of the last 20 answers */ pct: number | null; last: string; state: State; trend: 'up' | 'down' | null; wrong: {text: string; given: string; at: string}[]; seen: number; total: number};
export const COLS = 'created_at,day,source,item_kind,ref,vocab_id,topic,topic_key,qtype,direction,prompt,answer,answer2,correct,accepted,result,hint,explanation,seconds';
const RIGHT = new Set(['correct', 'near', 'self_known']), RECENT = 20;
export const pastOf = (rows: AttemptRow[]): Past[] => rows.filter(r => r.ref?.startsWith('wx:')).map(r => ({ref: r.ref!, at: r.created_at, ok: RIGHT.has(r.result), kind: r.qtype || ''}));
/** Per topic, from every answer about it: this practice, the daily exercises and the games together. Nothing is estimated. */
export function lineStats(rows: AttemptRow[], lang: string): Map<string, LineStat> {
  const by = new Map<string, AttemptRow[]>(), topics = lineTopics(lang), code = new Map(topics.map(t => [low(t.title), t.code as string]));
  for (const r of firstAnswers(rows).reverse()) { const c = r.item_kind === 'word' ? undefined : code.get(low(r.topic || '')); if (c) by.set(c, [...(by.get(c) || []), r]); }
  return new Map(topics.map(t => {
    const list = by.get(t.code) || [], pct = (l: AttemptRow[]) => (l.length ? Math.round(l.filter(r => RIGHT.has(r.result)).length / l.length * 100) : null), now = pct(list.slice(0, RECENT)), then = pct(list.slice(10, 30)), fresh = pct(list.slice(0, 10));
    const state: State = !list.length ? 'none' : list.length < 5 ? 'few' : now! >= 80 ? 'good' : now! >= 60 ? 'fair' : 'weak', refs = new Set(bankFor(t.code, 'C2').map(b => 'wx:vast-' + b.nr));
    const trend = list.length >= 15 && fresh! - then! >= 10 ? 'up' as const : list.length >= 15 && then! - fresh! >= 10 ? 'down' as const : null;
    return [t.code, {code: t.code, answered: list.length, pct: now, last: list[0]?.created_at || '', state, trend, seen: new Set(list.map(r => r.ref).filter(r => refs.has(r || ''))).size, total: refs.size,
      wrong: list.filter(r => !RIGHT.has(r.result) && r.correct).slice(0, 6).map(r => ({text: r.correct!, given: r.answer || '', at: r.created_at}))}];
  }));
}
/** What to do next: a weak point first, then the first point of the own level that was not practised yet. */
export function nextPoint(lang: string, level: string, stats: Map<string, LineStat>): Topic | null {
  const at = (l: string) => LEVELS.indexOf(l as typeof LEVELS[number]), own = lineTopics(lang).filter(t => at(t.level) <= Math.max(0, at(level)));
  const by = (s: State) => own.filter(t => stats.get(t.code)?.state === s);
  return by('weak').sort((a, b) => stats.get(a.code)!.pct! - stats.get(b.code)!.pct!)[0] || by('none').sort((a, b) => at(b.level) - at(a.level))[0] || by('few')[0] || by('fair')[0] || null;
}
