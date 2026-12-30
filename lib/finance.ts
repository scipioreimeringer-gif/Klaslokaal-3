// v168 (owner): ONE calculation for the money on the dashboard and on Betalingen. Pure and unit-tested; per currency.
//   received = money that was really paid in the period (a refund counts minus); Preply: once the lesson is given, after commission
//   given    = the value of the lessons given in the period, also out of a package
//   prepaid  = paid, but the lesson is not given yet · open = not paid yet
// Every figure is the sum of lines, so a list always adds up to the amount above it.
import {given, normCur, withTariff, type BillLesson, type Money, type Tariff} from './billing.ts';
import {share} from './pricing.ts';
import {preplyMoney, preplyStudent, type PreplyEvent, type PreplyPrice} from './preply.ts';

export type FinLesson = BillLesson & {payment_record_id?: string | null};
export type FinPackage = {id: string; student_id: string; lessons_total: number; unit_minutes?: number | null; price_cents: number | null; currency: string; paid_at: string | null};
export type FinUse = {lesson_id: string; package_id: string; minutes?: number | null};
export type FinRecord = {id: string; student_id: string; paid_on: string; amount_cents: number | null; currency: string | null; note?: string | null; credit_lessons: number; voided_at: string | null; package_id?: string | null; refund?: boolean; refund_of?: string | null};
/** lessons: with the student's standard price filled in (withTariff). names: student id → name. */
export type FinData = {lessons: FinLesson[]; packages: FinPackage[]; uses: FinUse[]; records: FinRecord[]; events: (PreplyEvent & {id: string})[]; prices: PreplyPrice[]; tariffs: Record<string, {price_cents: number | null; currency: string | null}>; names: Map<string, string>};
export type Source = 'lingavio' | 'preply';
/** estimated: no exact amount is known, so it was worked out from the standard price. */
export type Line = {key: string; kind: 'lesson' | 'payment' | 'package' | 'refund'; source: Source; student: string; name: string; day: string; money: Money; estimated?: boolean; minutes?: number; lesson?: string; left?: number; of?: number; note?: string; trial?: boolean};
export type Ledger = {received: Line[]; given: Line[]; prepaid: Line[]; open: Line[]};

/** The local day of a moment: in the time zone of the device (where the person is), or in `tz`. */
export function localDay(at: string | number, tz?: string): string {
  const d = new Date(at);
  if (tz) return new Intl.DateTimeFormat('en-CA', {timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit'}).format(d);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const money = (cents: number | null | undefined, cur: string | null | undefined): Money => cents == null || !cur ? {} : {[normCur(cur)]: cents};
const minutes = (l: {starts_at: string; ends_at: string}) => Math.max(0, Math.round((Date.parse(l.ends_at) - Date.parse(l.starts_at)) / 60e3));

/** The value of a lesson: its part of the package it comes from, else its own (or the student's standard) price. */
export function lessonValue(l: FinLesson, use: FinUse | undefined, pack: FinPackage | undefined): Money {
  if (!use || !pack || pack.price_cents == null) return money(l.price_cents, l.currency);
  return money(pack.unit_minutes ? share(pack.price_cents, pack.lessons_total, pack.unit_minutes, use.minutes ?? minutes(l)) : Math.round(pack.price_cents / pack.lessons_total), pack.currency);
}
/** The same value as the price of the lesson, for the chart. */
export function valued<T extends FinLesson>(lessons: T[], uses: FinUse[], packages: FinPackage[]): T[] {
  const u = new Map(uses.map(x => [x.lesson_id, x])), p = new Map(packages.map(x => [x.id, x]));
  return lessons.map(l => { const use = u.get(l.id), v = use && Object.entries(lessonValue(l, use, p.get(use.package_id)))[0]; return v ? {...l, currency: v[0], price_cents: v[1]} : l; });
}

export function ledger(d: FinData, now = Date.now(), tz?: string): Ledger {
  const day = (at: string | number) => localDay(at, tz), who = (id: string) => ({student: id, name: d.names.get(id) || '', source: 'lingavio' as const});
  const packs = new Map(d.packages.map(p => [p.id, p])), useOf = new Map(d.uses.filter(u => packs.has(u.package_id)).map(u => [u.lesson_id, u]));
  const records = d.records.filter(r => !r.voided_at), pays = records.filter(r => !r.refund), refunds = records.filter(r => r.refund);
  const byId = new Map(pays.map(r => [r.id, r])), ofPack = new Map(pays.filter(r => r.package_id).map(r => [r.package_id!, r]));
  const lesson = new Map(d.lessons.map(l => [l.id, l])), linked = new Map<string, FinLesson[]>(), value = (l: FinLesson) => { const u = useOf.get(l.id); return lessonValue(l, u, u && packs.get(u.package_id)); };
  /** already paid by the package itself, so never received again */
  const inPaidPack = (l: FinLesson) => { const u = useOf.get(l.id), p = u && packs.get(u.package_id); return !!p && !!p.paid_at && p.price_cents != null; };
  const out: Ledger = {received: [], given: [], prepaid: [], open: []};

  // ---- received
  for (const l of d.lessons) {
    if (l.payment_status !== 'paid') continue;
    const rec = l.payment_record_id ? byId.get(l.payment_record_id) : undefined, credit = useOf.has(l.id);
    if (rec && !credit) { linked.set(rec.id, [...(linked.get(rec.id) || []), l]); continue; }                       // counted with the registration
    if (inPaidPack(l) || rec?.amount_cents != null || l.price_cents == null || !rec && !l.payment_confirmed_at) continue;
    // a lesson paid with credit of which no amount is known: counted on the day the credit was paid
    out.received.push({...who(l.student_id), key: 'l' + l.id, kind: 'lesson', day: rec ? rec.paid_on : day(l.payment_confirmed_at!), money: money(l.price_cents, l.currency), lesson: l.id, minutes: minutes(l)});
  }
  for (const r of pays) {
    const pack = r.package_id ? packs.get(r.package_id) : undefined;
    let m = money(r.amount_cents, r.currency);
    if (r.amount_cents == null) { m = pack?.paid_at ? money(pack.price_cents, pack.currency) : {}; for (const l of linked.get(r.id) || []) for (const [c, v] of Object.entries(money(l.price_cents, l.currency))) m[c] = (m[c] || 0) + v; }
    if (Object.values(m).some(Boolean)) out.received.push({...who(r.student_id), key: 'r' + r.id, kind: r.package_id ? 'package' : 'payment', day: r.paid_on, money: m, note: r.note || undefined, of: pack?.lessons_total ?? (linked.get(r.id)?.length || undefined)});
  }
  for (const p of d.packages) if (p.paid_at && p.price_cents && !ofPack.has(p.id)) out.received.push({...who(p.student_id), key: 'p' + p.id, kind: 'package', day: day(p.paid_at), money: money(p.price_cents, p.currency), of: p.lessons_total});
  for (const r of refunds) out.received.push({...who(r.student_id), key: 'r' + r.id, kind: 'refund', day: r.paid_on, money: money(-(r.amount_cents || 0), r.currency), note: r.note || undefined});

  // ---- given (own lessons and Preply); Preply is received at the same moment
  for (const l of d.lessons) if (given(l, now)) out.given.push({...who(l.student_id), key: 'l' + l.id, kind: 'lesson', day: day(l.starts_at), money: value(l), lesson: l.id, minutes: minutes(l)});
  for (const e of d.events) {
    if (Date.parse(e.ends_at) > now) continue;
    const m = preplyMoney(e, d.prices), name = preplyStudent(e.title), line: Line = {key: 'e' + e.id, kind: 'lesson', source: 'preply', student: 'preply:' + name.toLowerCase(), name, day: day(e.starts_at), money: m && !m.trial ? money(m.net, m.currency) : {}, minutes: minutes(e), trial: m?.trial || undefined};
    out.given.push(line); if (Object.values(line.money).some(Boolean)) out.received.push(line);
  }

  // ---- prepaid: what is left of every paid package, and single lessons paid in advance
  const back = new Map<string, number>(); for (const r of refunds) if (r.refund_of) back.set(r.refund_of, (back.get(r.refund_of) || 0) + (r.amount_cents || 0));
  const minusRefund = (rec: string | undefined, cents: number) => { const b = rec ? back.get(rec) || 0 : 0, x = Math.min(b, cents); if (rec && x) back.set(rec, b - x); return cents - x; };
  for (const p of d.packages) {
    if (!p.paid_at) continue;
    const unit = p.unit_minutes || 1, all = p.lessons_total * unit, rec = ofPack.get(p.id);
    let gone = 0; for (const u of d.uses) if (u.package_id === p.id) { const l = lesson.get(u.lesson_id); if (!l || l.status === 'cancelled' || l.status === 'no_show_teacher' || given(l, now)) gone += p.unit_minutes ? u.minutes ?? (l ? minutes(l) : unit) : 1; }
    const left = Math.max(0, all - gone); if (!left) continue;
    let price = p.price_cents, cur: string | null = p.currency, estimated = false;
    if (price == null && rec?.amount_cents != null) { price = Math.max(0, rec.amount_cents - (linked.get(rec.id) || []).reduce((n, l) => n + (l.price_cents || 0), 0)); cur = rec.currency; estimated = !!linked.get(rec.id)?.length; }
    if (price == null) { const tr = d.tariffs[p.student_id]; if (tr?.price_cents != null) { price = tr.price_cents * p.lessons_total; cur = tr.currency || 'EUR'; estimated = true; } }
    const cents = price == null ? null : minusRefund(rec?.id, price - Math.round(price * gone / all));
    if (cents === 0 && price) continue;                                                        // the rest was paid back
    out.prepaid.push({...who(p.student_id), key: 'p' + p.id, kind: 'package', day: rec ? rec.paid_on : day(p.paid_at), money: money(cents, cur), left: left / unit, of: p.lessons_total, ...(estimated ? {estimated} : {})});
  }
  for (const l of d.lessons) {
    if (l.payment_status !== 'paid' || l.status !== 'scheduled' || given(l, now) || useOf.has(l.id)) continue;
    const cents = l.price_cents == null ? null : minusRefund(l.payment_record_id || undefined, l.price_cents); if (cents === 0 && l.price_cents) continue;
    out.prepaid.push({...who(l.student_id), key: 'l' + l.id, kind: 'lesson', day: day(l.starts_at), money: money(cents, l.currency), lesson: l.id, left: 1, of: 1, minutes: minutes(l)});
  }

  // ---- open. v151 (owner): a planned lesson counts too, but only of a student who has not paid for any lesson yet
  const payers = new Set([...d.lessons.filter(l => l.payment_status === 'paid').map(l => l.student_id), ...d.packages.filter(p => p.paid_at).map(p => p.student_id)]);
  for (const l of d.lessons) if ((l.payment_status === 'open' || l.payment_status === 'reported') && (given(l, now) || l.status === 'scheduled' && !payers.has(l.student_id)))
    out.open.push({...who(l.student_id), key: 'l' + l.id, kind: 'lesson', day: day(l.starts_at), money: money(l.price_cents, l.currency), lesson: l.id, minutes: minutes(l)});

  for (const k of ['received', 'given', 'prepaid', 'open'] as const) out[k].sort((a, b) => b.day.localeCompare(a.day) || a.key.localeCompare(b.key));
  return out;
}
/** period = '2026-12' (month) or '2026' (year), in local days. */
export const within = (lines: Line[], period: string, source?: Source | '') => lines.filter(l => l.day.startsWith(period + '-') && (!source || l.source === source));
export const total = (lines: Line[]): Money => { const m: Money = {}; for (const l of lines) for (const [c, v] of Object.entries(l.money)) m[c] = (m[c] || 0) + v; return m; };
export const guessed = (lines: Line[]) => lines.some(l => l.estimated);
export const lessonsLeft = (lines: Line[]) => Math.round(lines.reduce((n, l) => n + (l.left || 0), 0) * 10) / 10;
/** v239: what was earned with these lessons (of one learner) until now: the "given" lines, so the same rules as on Betalingen. */
export function earnedFrom(lessons: FinLesson[], packages: FinPackage[], uses: FinUse[], tariffs: Record<string, Tariff>, now = Date.now()): {money: Money; lessons: number; unpriced: number} {
  const l = ledger({lessons: withTariff(lessons, tariffs), packages, uses, records: [], events: [], prices: [], tariffs, names: new Map()}, now).given, money = total(l);
  if (!Object.keys(money).length) for (const x of Object.values(tariffs)) if (x.price_cents != null) money[normCur(x.currency || 'EUR')] = 0;   // nothing yet: 0 in the currency of this learner
  return {money, lessons: l.length, unpriced: l.filter(x => !Object.keys(x.money).length).length};
}
