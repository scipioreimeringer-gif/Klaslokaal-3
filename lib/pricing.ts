// v142 (owner): one way to change a lesson price — for one lesson, chosen lessons, or a student's price from a moment on.
import type {SupabaseClient} from '@supabase/supabase-js';

export type PriceScope = 'one' | 'pick' | 'from' | 'coming' | 'new';
type Change = {student: string; scope: PriceScope; cents: number; currency: string; lesson?: {id: string; starts_at: string}; ids?: string[]};
type Result = {error: string; count: number};

export const priceCents = (s: string) => { const n = Math.round(parseFloat(s.replace(',', '.')) * 100); return Number.isFinite(n) && n >= 0 && n <= 10000000 ? n : null; };

/** Lessons without a price of their own SHOW the standard price. Before that price changes they get the old one written down,
 *  so what was earned earlier never changes afterwards. */
export async function keepOldPrice(db: SupabaseClient, student: string, before?: string): Promise<string> {
  const b = await db.from('student_billing').select('price_cents,currency').eq('student_id', student).maybeSingle();
  if (b.error) return b.error.message;
  const old = b.data as {price_cents: number | null; currency: string | null} | null; if (old?.price_cents == null) return '';
  let q = db.from('lessons').update({price_cents: old.price_cents, currency: old.currency || 'EUR'}).eq('student_id', student).is('price_cents', null);
  if (before) q = q.lt('starts_at', before);
  return (await q).error?.message || '';
}

/** one/pick: only those lessons. from/coming: that lesson (or now) and later, plus new lessons. new: only lessons still to be planned.
 *  A series never touches lessons that are paid (or reported paid), cancelled, or booked on the website at the website's price. */
export async function applyPrice(db: SupabaseClient, c: Change): Promise<Result> {
  const price = {price_cents: c.cents, currency: c.currency}, ids = c.scope === 'pick' ? c.ids || [] : c.lesson ? [c.lesson.id] : [];
  let count = 0;
  if (c.scope !== 'one' && c.scope !== 'pick') { const e = await keepOldPrice(db, c.student); if (e) return {error: e, count}; }
  const changed = new Set<string>();
  if (ids.length) {
    const r = await db.from('lessons').update(price).eq('student_id', c.student).in('id', ids).select('id');
    if (r.error) return {error: r.error.message, count}; for (const x of r.data || []) changed.add(x.id as string);
  }
  if (c.scope === 'from' || c.scope === 'coming') {
    const r = await db.from('lessons').update(price).eq('student_id', c.student).gte('starts_at', c.lesson?.starts_at || new Date().toISOString())
      .neq('status', 'cancelled').neq('created_via', 'website').or('payment_status.is.null,payment_status.in.(open,na)').select('id');
    if (r.error) return {error: r.error.message, count: changed.size}; for (const x of r.data || []) changed.add(x.id as string);
  }
  count = changed.size;
  if (c.scope === 'one' || c.scope === 'pick') return {error: '', count};
  const u = await db.from('student_billing').upsert({student_id: c.student, ...price, updated_at: new Date().toISOString()}, {onConflict: 'student_id'});
  return {error: u.error?.message || '', count};
}

/** v144: what a lesson of `minutes` costs inside a package of `lessons` × `unit` minutes (the same rule as in the database). */
export const share = (total: number, lessons: number, unit: number, minutes: number) => Math.round(total * minutes / (lessons * unit));
