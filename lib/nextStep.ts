// v174: what a learner does first in one language (pure, unit-tested). Homework of the teacher always goes first; the rest
// only counts when there is really something stored for it.
export type Step = 'homework' | 'daily' | 'words' | 'lesson' | 'self';
export type DayState = 'none' | 'open' | 'busy' | 'done';
export type StepInput = {homework: number; daily: DayState; due: number; lesson: boolean};
/** The one big step. Practised today: words to repeat, otherwise free practice — never the same exercises again. */
export function nextStep(i: StepInput): Step {
  if (i.homework) return 'homework';
  if (i.daily === 'open' || i.daily === 'busy') return 'daily';
  return i.due > 0 ? 'words' : 'self';
}
/** The other actions, in a fixed order; what does not exist (no lesson yet, nothing to practise with) is left out. */
export function otherSteps(i: StepInput & {words: number}): Step[] {
  const big = nextStep(i);
  return (['daily', 'words', 'lesson', 'self'] as Step[]).filter(s => s !== big && (s !== 'daily' || i.daily !== 'none') && (s !== 'lesson' || i.lesson) && (s !== 'words' || i.words > 0));
}
/** Homework by date: the first deadline first, without a date last (the order of the list stays the same otherwise). */
export const byDue = <T extends {due_at: string | null}>(list: T[]): T[] => list.slice().sort((a, b) => (a.due_at ? Date.parse(a.due_at) : Infinity) - (b.due_at ? Date.parse(b.due_at) : Infinity) || 0);
/** Answered questions of unfinished homework (empty answers do not count, never more than there are). */
export const answered = (answers: unknown, total: number) => Math.min(total, (Array.isArray(answers) ? answers : []).filter(x => typeof x === 'string' && x.trim()).length);
