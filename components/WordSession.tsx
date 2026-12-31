'use client';
// v207: the rounds of the daily session with the new exercises (lib/wordex/session.ts). Everything is put ready by
// /api/word-exercises/fill, without AI, and frozen in daily_runs, so a refresh or another device continues at the same exercise.
import {useRef} from 'react';
import type {SupabaseClient} from '@supabase/supabase-js';
import {supabase} from '../lib/supabase';
import {authedPost} from '../lib/learning';
import {logPractice} from '../lib/practiceLog';
import type {Card} from '../lib/practice';
import type {RouteState} from '../lib/route';
import type {TopicPlan} from '../lib/wordex/adapt';
import {latest} from '../lib/wordex/bank';
import {rightOf} from '../lib/wordex/daily';
import {filled, type Mark} from '../lib/wordex/check';
import {loadFocus} from '../lib/wordex/mistakes';
import type {Combo, Word} from '../lib/wordex/plan';
import {mistakeRound} from '../lib/wordex/sameRule';
import {ERRORS, planSession, sessionItems, type OwnWord} from '../lib/wordex/session';
import {readyTopics, topicTitle} from '../lib/wordex/topics';
import type {Gloss} from '../lib/gloss';
import {meaningIn} from '../lib/wordex/meanings';
import {withSentence} from '../lib/wordex/example';
import type {GameSets} from './Learning';
import {WordPlayer, type Row} from './WordExercises';

type Vocab = OwnWord & Word & {example: string | null; gloss?: Gloss | null};
/** Puts today's exercises ready and reads them. Is that not possible, then with what was ready already. */
export const fillDay = (studentId: string, day: string) => authedPost<{foreign?: string[]; /** v254: the topics of today and the level of their sentences */ plans?: TopicPlan[]}>(supabase()!, '/api/word-exercises/fill', {studentId, day});
export async function readSession(db: SupabaseClient, studentId: string, lang: string, perDay: number, day: string, /** v232: started already, while the word lists are read */ fill = fillDay(studentId, day)) {
  let problem = '', foreign = new Set<string>(), plans: TopicPlan[] | undefined; try { const f = await fill; foreign = new Set(f.foreign || []); plans = f.plans; } catch (e) { problem = e instanceof Error ? e.message : String(e); }
  const [e, s, c, v] = await Promise.all([db.from('word_exercises').select('*').eq('student_id', studentId).eq('lang', lang).eq('status', 'active').is('used_on', null).limit(1000), db.from('student_topics').select('topic').eq('student_id', studentId),
    db.from('word_schedule').select('vocab_id,topic,step,due_on,done_at').eq('student_id', studentId).limit(5000), db.from('vocab_items').select('id,term,translation,example,pos,grammar,status,source,created_at,gloss').eq('student_id', studentId).not('approved_at', 'is', null).order('created_at', {ascending: false}).limit(3000)]);
  const bad = e.error || s.error || c.error || v.error; if (bad) throw new Error(bad.message);
  const words = ((v.data || []) as Vocab[]).filter(w => !foreign.has(w.id)) /* v222: no words of another language */, schedule = (c.data || []) as Combo[], topics: string[] = plans ? plans.map(p => p.topic) : readyTopics((s.data || []).map(x => String(x.topic)), lang), wrong = topics.length ? await loadFocus(db, studentId, words, lang, day) : [];
  const right = rightOf(schedule), x = sessionItems({items: ((e.data || []) as Row[]).map(latest), words, schedule, topics, perDay, day, seed: studentId, wrong, plans}), gloss = new Map(words.map(w => [w.id, w.gloss])), row = (y: Row): Row => { const tr = !y.topic && gloss.get(y.vocab_id || ''); return {...y, ...(tr ? {extra: {...y.extra, tr}} : {}) /* v258 */, right: right.get(y.vocab_id || '') || 0}; };   // frozen with the set, so a refresh shows the same help
  return {words: x.words.map(row), fresh: x.fresh as Vocab[], grammar: x.grammar.map(g => ({...g, items: g.items.map(row)})), problem};
}
/** Today's route, stored at once so that every device has the same one. null = there is nothing to practise, or the day has begun already. */
export async function startSession(o: {studentId: string; lang: string; perDay: number; day: string; /** v211: the language of the meanings */ ex: string; sets: GameSets; own: {id: string; translation: string}[]; fill?: ReturnType<typeof fillDay>}): Promise<RouteState | null> {
  const db = supabase()!, x = await readSession(db, o.studentId, o.lang, o.perDay, o.day, o.fill), meaning = new Map(o.own.map(w => [w.id, w.translation])), today = new Set(x.words.map(e => e.vocab_id));
  // new words are first met on a card; the other cards are words that are not asked in the next round
  const fresh: Card[] = withSentence(x.fresh.filter(w => w.translation), o.lang).map(w => ({key: 'v:' + w.id, vocabId: w.id, term: w.term, meaning: meaning.get(w.id) || w.source === 'level' && meaningIn(o.lang, w.term, o.ex) || w.translation, example: w.example || undefined, pos: w.pos || undefined, source: 'own', state: 'new'}));
  const flash = [...fresh, ...o.sets.words.cards.filter(c => c.source === 'own' && !today.has(c.vocabId || ''))];
  if (!x.words.length && !x.grammar.length) return null;
  const route = planSession(o.day, {flash, words: x.words, grammar: x.grammar, match: o.sets.pairs.cards, errors: mistakeRound(o.sets.errors, ERRORS, x.grammar.flatMap(g => g.items.map(e => e.variant)))});
  const questions = [...x.words, ...x.grammar.flatMap(g => g.items)].map(e => ({...e, kind: 'wx', ref: 'wx:' + e.id})), w = await db.from('daily_runs').insert({student_id: o.studentId, day: o.day, questions, answers: [], route});
  return w.error?.code === '23505' ? null : route;
}
/** One round: the answers are stored one by one; the repetition is decided by the database (answer_word_exercise). */
export function WordRound({items, from, lang, studentId, day, carded, onStep, onDone}: {items: Row[]; from: number; lang: string; studentId: string; day: string; /** words that were on a card today: right counts once a day */ carded: Set<string>; onStep: (ok: boolean) => void; onDone: () => void}) {
  const sending = useRef<Promise<unknown>>(Promise.resolve()), began = useRef(Date.now());
  function answered(e: Row, mark: Mark, given: string[]) {
    const db = supabase()!, ok = mark === 'correct', seconds = (Date.now() - began.current) / 1000; began.current = Date.now(); onStep(ok);
    sending.current = sending.current.then(() => db.rpc('answer_word_exercise', {p_id: e.id, p_ok: mark === 'shown' ? null : ok /* null = the word was shown */, p_answer: given.join(' … ').slice(0, 300), p_day: day})).catch(() => undefined);
    void logPractice(db, studentId, {source: 'daily', result: ok ? 'correct' : given.length ? 'wrong' : 'unknown', item_kind: e.topic ? 'grammar' : 'word', vocab_id: e.vocab_id, ref: e.topic && e.variant.startsWith('vast-') ? 'wx:' + e.variant : null /* v254: tells the level of the sentence */, topic: e.topic ? topicTitle(e.topic) : null, qtype: e.form, direction: e.topic ? null : 'active', prompt: [e.sentence, [e.cue, ...e.hints].filter(Boolean).join(', ')].filter(Boolean).join(' · '),
      answer: given.join(' … '), correct: filled(e.sentence, e.answers[0]), accepted: e.answers.slice(1).map(a => a.join(' … ')), seconds, day}, e.topic || ok && carded.has(e.vocab_id || '') ? null : ok).catch(() => undefined);
  }
  return <WordPlayer items={items} lang={lang} studentId={studentId} from={from} onAnswer={answered} onEnd={() => void sending.current.then(onDone)} onReport={async e => { const r = await supabase()!.rpc('report_word_exercise', {p_id: e.id, p_note: ''}); if (r.error) throw new Error(r.error.message); }}/>;
}
/** After the last of these rounds the day is written down once, like the ten questions before (XP and streak). */
export async function endSession(o: {studentId: string; userId: string; day: string; route: RouteState; score: number; total: number; wrong: string[]; grammar: string[]}) {
  const db = supabase()!, p = await db.from('practice_sessions').select('details').eq('student_id', o.studentId).eq('kind', 'daily').order('created_at', {ascending: false}).limit(3);
  if (!((p.data || []) as {details: {day?: string} | null}[]).some(x => x.details?.day === o.day)) await db.from('practice_sessions').insert({student_id: o.studentId, user_id: o.userId, kind: 'daily', score: o.score, total: o.total, details: {day: o.day, words: o.wrong, grammar: o.grammar}});
  await db.from('daily_runs').update({finished_at: new Date().toISOString()}).eq('student_id', o.studentId).eq('day', o.day);
}
