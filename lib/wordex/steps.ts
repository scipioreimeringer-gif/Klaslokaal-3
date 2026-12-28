// v165: how much help the learner gets with a word (pure, unit-tested, no AI). New: the meaning in the own language ·
// (v192: and the first letter) · once right: only the first letter · three times right: only the sentence, when just one word fits.
import type {Exercise} from './check.ts';
import {fitsGaps} from './verbs.ts';

export type Step = 'a' | 'b' | 'c';
/** right = right answers in a row for the word itself (word_schedule, topic ''). */
export const stepOf = (right: number | null | undefined): Step => ((right || 0) >= 3 ? 'c' : (right || 0) >= 1 ? 'b' : 'a');
export const STEP_NAMES: Record<Step, string> = {a: 'Nieuw: betekenis en eerste letter', b: 'Eén keer goed: alleen de eerste letter', c: 'Drie keer goed: alleen de zin'};
export type View = {step: Step; cue: string; hints: string[]; /** shown in front of the gap */ letter: string; instruction: string; answers: string[][]; /** the last gap may stay empty (bellen instead of opbellen) */ loose: boolean};
const first = (s: string) => [...String(s || '')][0] || '';
export function viewOf(e: Exercise, right: number | null | undefined): View {
  const step = stepOf(right), x = e.extra || {}, base: View = {step, cue: e.cue, hints: e.hints, letter: '', instruction: e.instruction, answers: e.answers, loose: false}, letter = first(e.answers[0]?.[0]);
  // v192: a new word gets the most help (meaning and first letter). Later less: only the letter, or only the meaning when the letter does not decide (goed o___: onthouden or opschrijven)
  if (e.form === 'word' && x.first) return {...base, letter};   // v207: without a sentence only both together tell which word
  if (e.form === 'word') return step === 'a' ? {...base, letter} : x.meant ? base : {...base, cue: '', hints: [], letter: step === 'c' && x.alone ? '' : letter};
  // an expression always shows what the whole expression means
  if (e.form === 'expression') return {...base, letter: step === 'c' && x.alone ? '' : letter};
  // a verb the learner knows well: the meaning instead of the infinitive, and verbs that mean the same are right too
  if (e.form === 'conjugate' && step === 'c' && x.meaning && x.known) return {...base, cue: x.meaning, instruction: 'Vul het goede werkwoord in, in de goede vorm.', answers: [...e.answers, ...(x.syn || []).filter(a => fitsGaps(a, e.answers[0]))], loose: [...(x.near || []).map(n => n.a), ...(x.syn || [])].some(a => a.some(y => !y))};   // v167: one word for every gap; bellen for opbellen is "Goede zin, maar …"
  return base;
}
/** v206: "fim de semana" behind the letter f: the learner must know that the answer is three words. 0 = one word, nothing to say. */
export const wordsAsked = (e: Pick<Exercise, 'form' | 'answers'>) => { const n = e.form === 'word' && e.answers[0]?.length === 1 ? e.answers[0][0].trim().split(/\s+/).length : 1; return n > 1 ? n : 0; };
export type Help = {k: 'meaning' | 'letter' | 'word'; text: string};
/** The button "Hulp": the meaning, then the first letter, then the word; what is on the screen already is left out. */
export function helpFor(e: Exercise, v: View): Help[] {
  if (e.options.length) return []; const x = e.extra || {}, meaning = x.meaning || '', word = e.answers[0].join(' … '), out: Help[] = [];
  if (meaning && v.cue !== meaning) out.push({k: 'meaning', text: meaning}); if (!v.letter) out.push({k: 'letter', text: first(word)}); return [...out, {k: 'word', text: word}];
}
