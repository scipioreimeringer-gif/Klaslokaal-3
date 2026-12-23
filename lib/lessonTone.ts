// v141 (owner): the colour of a lesson card says how it stands. Preply = pink (its own class in the agenda).
import type {Lesson} from './lessons.ts';
import {lessonState} from './lessons.ts';
import {isTrial} from './invite.ts';

type L = Pick<Lesson, 'status' | 'starts_at' | 'ends_at' | 'payment_status'> & {created_via?: string | null};
/** Booked on the website, or for a student made with the button "Proefles". */
export const isTrialLesson = (l: L, email?: string | null) => l.created_via === 'website' || isTrial(email);
/** trial: grey, blue once paid (or free) · others: green = paid, orange = not paid, plain = nothing to pay here (package,
 *  month, or no payment administration at all). */
export function lessonTone(l: L, email: string | null | undefined, billing: boolean): 'trial' | 'trial-paid' | 'paid' | 'open' | 'plain' {
  const p = l.payment_status;
  if (isTrialLesson(l, email)) return p === 'paid' || p === 'na' ? 'trial-paid' : 'trial';
  if (p === 'paid') return 'paid';
  if (p === 'open' || p === 'reported') return 'open';
  return p === 'na' || !billing ? 'plain' : 'open';
}
/** The check mark: every lesson that is over. Not when cancelled or missed, nor with payment "Niet van toepassing" — unless
 *  the teacher marked that lesson "Afgerond". */
export const isOver = (l: L, now: number) => l.status === 'completed' || (l.payment_status !== 'na' && lessonState(l, now) === 'completed');
