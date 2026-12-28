// v214: the learner's lessons with a payment status, sorted by what they mean for the learner.
// A cancelled lesson is not something to pay (the teacher's overview leaves it out too, lib/billing.ts); a paid one stays visible.
import {normCur, type BillLesson, type Money} from './billing.ts';

export type MyPayments = {due: BillLesson[]; waiting: BillLesson[]; coming: BillLesson[]; paid: BillLesson[]};
export function myPayments(lessons: BillLesson[], now: number): MyPayments {
  const out: MyPayments = {due: [], waiting: [], coming: [], paid: []};
  for (const l of lessons) {
    if (l.payment_status === 'paid') { out.paid.push(l); continue; }
    if (l.status === 'cancelled' || l.status === 'no_show_teacher') continue;
    if (l.payment_status === 'reported') out.waiting.push(l);
    else if (l.payment_status === 'open') (Date.parse(l.starts_at) <= now ? out.due : out.coming).push(l);
  }
  const up = (a: BillLesson, b: BillLesson) => a.starts_at.localeCompare(b.starts_at);
  out.due.sort(up); out.waiting.sort(up); out.coming.sort(up); out.paid.sort((a, b) => up(b, a));
  return out;
}
/** Total per currency (cents); empty when no lesson has a price. */
export function sumPrices(lessons: BillLesson[]): Money {
  const m: Money = {};
  for (const l of lessons) if (l.price_cents != null) { const c = normCur(l.currency) || 'EUR'; m[c] = (m[c] || 0) + l.price_cents; }
  return m;
}
