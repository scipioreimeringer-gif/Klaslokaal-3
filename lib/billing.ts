// v61: payment administration — pure helpers (unit-tested). Amounts are kept PER CURRENCY (never added across
// currencies); money received is kept apart from the value of lessons actually given.
export type PayStatus = 'open' | 'reported' | 'paid' | 'na';
export type BillLesson = {id: string; student_id: string; starts_at: string; ends_at: string; status: string; payment_status?: PayStatus | null;
  price_cents?: number | null; currency?: string | null; payment_confirmed_at?: string | null; /** v144: paid from a package (its price is counted there) */ from_package?: boolean};
export type BillPackage = {id: string; student_id?: string; lessons_total: number; used: number; remaining: number; price_cents: number | null; currency: string; paid_at: string | null};
export type Money = Record<string, number>;   // currency → cents

/** v118: a typed currency → its ISO code ("DOL", "$" → USD; "€" → EUR; "R$" → BRL …); unknown text stays as typed. */
const ALIAS: Record<string, string> = {DOL: 'USD', DOLLAR: 'USD', DOLAR: 'USD', DOLLARS: 'USD', 'US$': 'USD', $: 'USD', US: 'USD', EURO: 'EUR', EUROS: 'EUR', '€': 'EUR', EU: 'EUR',
  'R$': 'BRL', REAL: 'BRL', REAIS: 'BRL', RS: 'BRL', '£': 'GBP', POUND: 'GBP', PND: 'GBP'};
export const normCur = (c: string | null | undefined) => { const x = String(c || '').trim().toUpperCase(); return ALIAS[x] || x; };
const add = (m: Money, cur: string | null | undefined, cents: number | null | undefined) => { if (!cur || cents == null) return; const c = normCur(cur); m[c] = (m[c] || 0) + cents; };
/** v118: the total of amounts in several currencies in ONE currency, with rates per 1 EUR (ECB). null = a rate is missing. */
export function convert(m: Money, to: string, rates: Record<string, number>): number | null {
  const r: Record<string, number> = {...rates, EUR: 1}, target = r[normCur(to)]; if (!target) return null;
  let sum = 0; for (const [cur, cents] of Object.entries(m)) { const k = r[normCur(cur)]; if (!k) return null; sum += cents / k * target; }
  return Math.round(sum);
}
export const inMonth = (iso: string | null | undefined, month: string) => !!iso && iso.slice(0, 7) === month;   // month = 'YYYY-MM'
export const given = (l: BillLesson, now: number) => l.status === 'completed' || l.status === 'no_show_student' || (l.status === 'scheduled' && Date.parse(l.ends_at) <= now);

export function summary(lessons: BillLesson[], packages: BillPackage[], month: string, now = Date.now()) {
  const received: Money = {}, outstanding: Money = {}, givenValue: Money = {};
  const payers = new Set([...lessons.filter(l => l.payment_status === 'paid').map(l => l.student_id), ...packages.filter(p => p.paid_at).map(p => p.student_id)]);
  let lessonsGiven = 0;
  for (const l of lessons) {
    if (l.payment_status === 'paid' && !l.from_package && inMonth(l.payment_confirmed_at, month)) add(received, l.currency, l.price_cents);
    // v151 (owner): a planned lesson counts too, but only of a student who has not paid for any lesson yet
    if ((l.payment_status === 'open' || l.payment_status === 'reported') && (given(l, now) || l.status === 'scheduled' && !payers.has(l.student_id))) add(outstanding, l.currency, l.price_cents);
    if (given(l, now) && inMonth(l.starts_at, month)) { lessonsGiven++; add(givenValue, l.currency, l.price_cents); }
  }
  for (const p of packages) if (inMonth(p.paid_at, month)) add(received, p.currency, p.price_cents);
  return {received, outstanding, givenValue, lessonsGiven, prepaidLeft: packages.reduce((n, p) => n + Math.max(0, p.remaining), 0)};
}

/** Amounts of two sources together, per currency. */
export const sumMoney = (...ms: Money[]) => { const r: Money = {}; for (const m of ms) for (const [c, v] of Object.entries(m)) add(r, c, v); return r; };
/** v161: what came on top of the amounts seen last time (a new month starts at 0; never seen before = nothing new). */
export function gainSince(seen: {month: string; money: Money} | null, now: {month: string; money: Money}): Money {
  if (!seen?.month) return {}; const old = seen.month === now.month ? sumMoney(seen.money || {}) : {};
  return Object.fromEntries(Object.entries(sumMoney(now.money)).map(([c, v]) => [c, v - (old[c] || 0)]).filter(([, v]) => (v as number) > 0)) as Money;
}

/** whole = without cents; zeros = also show an amount of 0 (v131, the bars in the agenda). */
export function fmtMoney(m: Money, locale = 'nl-NL', whole = false, zeros = false) {
  const digits = whole ? {minimumFractionDigits: 0, maximumFractionDigits: 0} : {};
  const n: Money = {}; for (const [c, v] of Object.entries(m)) add(n, c, v); // v118: "DOL" and "USD" are one currency
  const parts = Object.entries(n).filter(([, v]) => v || zeros).map(([cur, cents]) => { try { return new Intl.NumberFormat(locale, {style: 'currency', currency: cur, ...digits}).format(cents / 100); } catch { return `${(cents / 100).toFixed(2)} ${cur}`; } });
  return parts.length ? parts.join(' + ') : '—';
}
/** v146: for the narrow month cells on a phone: whole amounts without spaces ("€25+$16"). */
export function fmtTiny(m: Money, locale = 'nl-NL') {
  const n: Money = {}; for (const [c, v] of Object.entries(m)) add(n, c, v);
  return Object.entries(n).filter(([, v]) => v).map(([currency, cents]) => { try { return new Intl.NumberFormat(locale, {style: 'currency', currency, currencyDisplay: 'narrowSymbol', minimumFractionDigits: 0, maximumFractionDigits: 0}).format(cents / 100).replace(/\s/g, ''); } catch { return Math.round(cents / 100) + currency; } }).join(' +') || '—';
}
export const fmtPrice = (cents: number | null | undefined, cur: string | null | undefined, locale = 'nl-NL') => cents == null || !cur ? '' : fmtMoney({[cur]: cents}, locale);
export const PAY_LABEL: Record<PayStatus, string> = {open: 'Openstaand', reported: 'Betaling gemeld', paid: 'Betaald', na: 'Niet van toepassing'};

/* v88: what the teacher EARNED (value of lessons given, at the lesson's own price) per local day — "today", "this week"
   (Monday start), "this month", the last 7 days and what is still planned this month. Cancelled lessons and lessons the
   teacher missed never count; a student no-show counts (as in the billing summary). Per currency, never added across. */
const localDay = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export function earnings(lessons: BillLesson[], now = Date.now()) {
  const today = localDay(now), d = new Date(now), month = today.slice(0, 7);
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)).getTime();
  const days = Array.from({length: 7}, (_, i) => localDay(now - (6 - i) * 86400e3));
  const out = {today: {} as Money, week: {} as Money, month: {} as Money, planned: {} as Money, perDay: days.map(day => ({day, money: {} as Money, lessons: 0})), priced: 0, unpriced: 0};
  for (const l of lessons) {
    if (l.status === 'cancelled' || l.status === 'no_show_teacher') continue;
    const start = Date.parse(l.starts_at), day = localDay(start);
    if (l.price_cents == null) { if (given(l, now) && day.slice(0, 7) === month) out.unpriced++; continue; }
    out.priced++;
    if (!given(l, now)) { if (day.slice(0, 7) === month) add(out.planned, l.currency, l.price_cents); continue; }
    if (day === today) add(out.today, l.currency, l.price_cents);
    if (start >= monday) add(out.week, l.currency, l.price_cents);
    if (day.slice(0, 7) === month) add(out.month, l.currency, l.price_cents);
    const pd = out.perDay.find(x => x.day === day); if (pd) { add(pd.money, l.currency, l.price_cents); pd.lessons++; }
  }
  return out;
}
/** The value of a group of lessons (the agenda passes one day's lessons): earned when given, otherwise planned. */
export function dayValue(lessons: BillLesson[], now = Date.now()) {
  const earned: Money = {}, planned: Money = {};
  for (const l of lessons) {
    if (l.status === 'cancelled' || l.status === 'no_show_teacher' || l.price_cents == null) continue;
    add(given(l, now) ? earned : planned, l.currency, l.price_cents);
  }
  return {earned, planned};
}

/* v115 (owner: "per les zien hoeveel je verdient"): a lesson without its own price shows the student's standard price
 * (Tarieven). Display only — nothing is written; a lesson's own price always wins. */
export type Tariff = {price_cents: number | null; currency: string | null};
export function withTariff<T extends {student_id: string; price_cents?: number | null; currency?: string | null}>(ls: T[], tariffs: Record<string, Tariff>): (T & {price_default?: boolean})[] {
  return ls.map(l => { const tr = tariffs[l.student_id]; return l.price_cents == null && tr && tr.price_cents != null ? {...l, price_cents: tr.price_cents, currency: tr.currency || 'EUR', price_default: true} : l; });
}
