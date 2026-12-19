// v126: what a Preply lesson earns (pure, unit-tested). The teacher types the price as it is on Preply; the commission
// comes off here. A trial lesson earns nothing. Prices: table `preply_prices` (v126.sql), private to the owner.
import type {BillLesson} from './billing';
export const PREPLY_FEE = 18;   // % — the starting value; each price keeps its own percentage
export type PreplyPrice = {student: string; external_id: string; valid_from: string; price_cents: number | null; minutes: number; currency: string; fee_pct: number; trial: boolean | null};
export type PreplyEvent = {title: string; starts_at: string; ends_at: string; external_id?: string | null};
export type PreplyMoney = {trial: boolean; gross: number; net: number; currency: string; fee: number};

/** "Bernard V. - Preply lesson" → "Bernard V." */
export const preplyStudent = (title: string) => title.replace(/\s*[-–—|:]\s*preply\b.*$/i, '').trim() || title.trim();
const mins = (e: PreplyEvent) => Math.max(1, Math.round((Date.parse(e.ends_at) - Date.parse(e.starts_at)) / 60e3));
/** The student's price that applies on the day of this lesson. */
export function studentPrice(e: PreplyEvent, prices: PreplyPrice[]) {
  const who = preplyStudent(e.title).toLowerCase(), start = Date.parse(e.starts_at);
  return prices.filter(p => !p.external_id && p.student === who && p.price_cents != null && Date.parse(p.valid_from) <= start).sort((a, b) => Date.parse(b.valid_from) - Date.parse(a.valid_from))[0];
}
/** null = no price known yet. A shorter or longer lesson than the price was typed for counts in proportion. */
export function preplyMoney(e: PreplyEvent, prices: PreplyPrice[]): PreplyMoney | null {
  const own = e.external_id ? prices.find(p => p.external_id === e.external_id) : undefined;
  if (own?.trial ?? /\b(trial|proefles)\b/i.test(e.title)) return {trial: true, gross: 0, net: 0, currency: '', fee: 0};
  const p = own?.price_cents != null ? own : studentPrice(e, prices);
  if (!p || p.price_cents == null) return null;
  const gross = Math.round(p.price_cents * mins(e) / p.minutes), fee = Number(p.fee_pct);
  return {trial: false, gross, net: Math.round(gross * (100 - fee) / 100), currency: p.currency, fee};
}
/** As a lesson for the totals (day, week, month): the amount after commission. */
export function preplyBill(e: PreplyEvent & {id: string}, prices: PreplyPrice[]): BillLesson {
  const m = preplyMoney(e, prices);
  return {id: e.id, student_id: '', starts_at: e.starts_at, ends_at: e.ends_at, status: 'scheduled', price_cents: m ? m.net : null, currency: m ? m.currency || null : null};
}
/** Students in these lessons without a price (trial lessons need none), each with the length of their lesson. */
export function unpriced(events: PreplyEvent[], prices: PreplyPrice[]) {
  const m = new Map<string, {name: string; minutes: number}>();
  for (const e of events) { const name = preplyStudent(e.title); if (name !== 'Preply' && !m.has(name.toLowerCase()) && !preplyMoney(e, prices)) m.set(name.toLowerCase(), {name, minutes: mins(e)}); }
  return [...m.values()].sort((a, b) => a.name.localeCompare(b.name));
}
