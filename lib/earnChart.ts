// v164 (owner): what you earned and what is still planned, per week (days), month (days) or year (months). Pure: the same rules as
// `earnings` (a lesson counts once it is given; cancelled lessons and lessons the teacher missed never count), per currency.
import {given, normCur, type BillLesson, type Money} from './billing.ts';

export type Kind = 'week' | 'month' | 'year';
/** source: a Preply lesson (after commission) or an own one */
export type EarnLesson = BillLesson & {preply?: boolean};
export type Slot = {from: number; to: number; earned: Money; planned: Money; minutes: number; plannedMinutes: number; lessons: number};
const add = (m: Money, cur: string | null | undefined, cents: number | null | undefined) => { if (!cur || !cents) return; const c = normCur(cur); m[c] = (m[c] || 0) + cents; };
const day = (d: Date, n = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** The start of the period `step` periods away from the one with this moment (local time; a week starts on Monday). */
export function startOf(kind: Kind, at: number, step = 0): Date {
  const d = new Date(at);
  return kind === 'week' ? day(d, -((d.getDay() + 6) % 7) + 7 * step) : kind === 'month' ? new Date(d.getFullYear(), d.getMonth() + step, 1) : new Date(d.getFullYear() + step, 0, 1);
}
/** The borders of the bars: every day of the week or month, every month of the year (days of 23 or 25 hours are fine). */
export function borders(kind: Kind, at: number): number[] {
  const a = startOf(kind, at), end = startOf(kind, at, 1).getTime(), out: number[] = [];
  for (let i = 0; ; i++) { const x = (kind === 'year' ? new Date(a.getFullYear(), i, 1) : day(a, i)).getTime(); out.push(x); if (x >= end) return out; }
}
export function earnSeries(lessons: EarnLesson[], kind: Kind, at: number, now = Date.now()) {
  const b = borders(kind, at), slots: Slot[] = b.slice(0, -1).map((from, i) => ({from, to: b[i + 1], earned: {}, planned: {}, minutes: 0, plannedMinutes: 0, lessons: 0}));
  const out = {from: b[0], to: b[b.length - 1], slots, earned: {} as Money, planned: {} as Money, own: {} as Money, preply: {} as Money, minutes: 0, plannedMinutes: 0, lessons: 0, priced: 0, unpriced: 0};
  for (const l of lessons) {
    if (l.status === 'cancelled' || l.status === 'no_show_teacher') continue;
    const start = Date.parse(l.starts_at), s = slots.find(x => start >= x.from && start < x.to); if (!s) continue;
    const done = given(l, now), min = Math.max(0, Math.round((Date.parse(l.ends_at) - start) / 60e3));
    if (done) { s.minutes += min; out.minutes += min; s.lessons++; out.lessons++; } else { s.plannedMinutes += min; out.plannedMinutes += min; }
    if (l.price_cents == null) { if (done) out.unpriced++; continue; }
    if (l.price_cents) out.priced++;
    for (const m of done ? [s.earned, out.earned, l.preply ? out.preply : out.own] : [s.planned, out.planned]) add(m, l.currency, l.price_cents);
  }
  return out;
}
/** What was earned in the period before, up to the same moment in it (so an unfinished month is compared fairly). */
export function before(lessons: EarnLesson[], kind: Kind, at: number, now = Date.now()) {
  const from = startOf(kind, at).getTime(), to = startOf(kind, at, 1).getTime(), prev = startOf(kind, at, -1).getTime(), partly = now >= from && now < to;
  const until = partly ? Math.min(prev + (now - from), from) : from;
  const s = earnSeries(lessons.filter(l => { const x = Date.parse(l.starts_at); return x >= prev && x < from && Date.parse(l.ends_at) <= until; }), kind, prev, now);
  return {earned: s.earned, minutes: s.minutes, partly};
}
/** Round values for the axis: 0 up to just above the highest value. */
export function ticks(max: number): number[] {
  if (!(max > 0)) return [0];
  const raw = max / 3, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(x => x * p).find(x => x >= raw)!;
  const out = [0]; while (out[out.length - 1] < max) out.push(out.length * step); return out;
}
