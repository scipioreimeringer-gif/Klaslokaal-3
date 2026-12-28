// v211: what one learner practised in the daily exercises of the last 14 days and what often goes wrong, from stored answers only (no AI).
import {firstAnswers, type AttemptRow} from './practiceResults.ts';
import {attemptVerdict, DAYS} from './work.ts';

export const OFTEN = 2;   // wrong once can be a slip
export type Example = {given: string; correct: string};
export type Point = {topic: string; answered: number; wrong: number; example: Example | null};
export type WordPoint = {id: string; answered: number; wrong: number};
export type Review = {answered: number; pct: number; days: number; wrong: Point[]; words: WordPoint[]; practised: {topic: string; answered: number}[]; wordCount: number};

const SOURCES = new Set(['daily', 'errors']);   // the exercises where the learner writes or chooses; cards and pairs say little
export function practiceReview(attempts: AttemptRow[], now = Date.now()): Review {
  const rows = firstAnswers(attempts.filter(r => SOURCES.has(r.source) && Date.parse(r.created_at) >= now - DAYS * 864e5));   // oldest first
  const topics = new Map<string, Point>(), words = new Map<string, WordPoint>(); let good = 0;
  for (const r of rows) {
    const bad = attemptVerdict(r.result) === 'wrong'; if (!bad) good++;
    if (r.item_kind === 'word') { if (!r.vocab_id) continue; const w = words.get(r.vocab_id) || {id: r.vocab_id, answered: 0, wrong: 0}; w.answered++; if (bad) w.wrong++; words.set(w.id, w); continue; }
    const topic = (r.topic || '').trim(); if (!topic) continue;
    const p = topics.get(topic.toLowerCase()) || {topic, answered: 0, wrong: 0, example: null}; p.answered++; topics.set(topic.toLowerCase(), p);
    if (bad) { p.wrong++; if (r.correct && (r.answer || !p.example)) p.example = {given: r.answer || '', correct: r.correct}; }   // the latest one with an answer
  }
  const hard = <T extends {wrong: number; answered: number}>(l: Iterable<T>) => [...l].filter(x => x.wrong >= OFTEN).sort((a, b) => b.wrong - a.wrong || b.wrong / b.answered - a.wrong / a.answered);
  return {answered: rows.length, pct: rows.length ? Math.round(good / rows.length * 100) : 0, days: new Set(rows.map(r => r.day)).size, wrong: hard(topics.values()).slice(0, 4), words: hard(words.values()).slice(0, 8),
    practised: [...topics.values()].sort((a, b) => b.answered - a.answered).map(({topic, answered}) => ({topic, answered})), wordCount: words.size};
}
