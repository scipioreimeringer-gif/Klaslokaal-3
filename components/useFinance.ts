'use client';
// v168: loads everything the money figures and the counts are made of, once, for the dashboard, Betalingen and the filtered lists
// (lib/finance.ts and lib/activity.ts do the counting). RLS limits every query to the teacher's own data. Database only, no AI.
import {useCallback, useEffect, useState} from 'react';
import {keep,keptOf} from '../lib/keep';
import {supabase} from '../lib/supabase';
import {loadStudents, type StudentRecord} from '../lib/data';
import {withTariff, type Tariff} from '../lib/billing';
import {ledger, type FinData, type FinLesson, type FinPackage, type FinRecord, type FinUse, type Ledger} from '../lib/finance';
import {activity, activitySince, type Activity} from '../lib/activity';
import type {PreplyPrice} from '../lib/preply';
import {useAuth} from './Auth';

type Page<T> = PromiseLike<{data: T[] | null; error: unknown}>;
/** All rows, also when there are more than one answer of the database holds. strict: an error is thrown, not an empty list. */
export async function every<T>(q: (from: number, to: number) => unknown, strict = false): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; i < 8; i++) { const r = await (q(i * 1000, i * 1000 + 999) as Page<T>); if (r.error && strict) throw r.error; if (r.error || !r.data) break; out.push(...r.data); if (r.data.length < 1000) break; }
  return out;
}
/** v139: the standard price per student (own students only, RLS). */
export async function loadTariffs(): Promise<Record<string, Tariff>> {
  const {data} = await supabase()!.from('student_billing').select('student_id,price_cents,currency').then(r => r, () => ({data: null}));
  return Object.fromEntries(((data || []) as ({student_id: string} & Tariff)[]).map(b => [b.student_id, b]));
}
/** Paid packages of these students and the lessons taken from them. */
export async function loadPackages(mine: (student: string) => boolean): Promise<{packages: FinPackage[]; uses: FinUse[]}> {
  const db = supabase()!, [p, u] = await Promise.all([every<FinPackage>((a, b) => db.from('lesson_packages').select('*').order('id').range(a, b)), every<FinUse>((a, b) => db.from('lesson_package_uses').select('*').order('lesson_id').range(a, b))]);
  const packages = p.filter(x => mine(x.student_id)), ids = new Set(packages.map(x => x.id));
  return {packages, uses: u.filter(x => ids.has(x.package_id))};
}
/** on: does this teacher use the payment administration? raw: lessons without the standard price filled in. */
export type Finance = {on: boolean; now: number; students: StudentRecord[]; raw: FinLesson[]; data: FinData; ledger: Ledger; activity: Activity};

async function load(uid: string): Promise<Finance> {
  const db = supabase()!, now = Date.now(), since = new Date(Math.min(now - 400 * 86400e3, new Date(new Date(now).getFullYear(), 0, 1).getTime())).toISOString();
  const students = (await loadStudents(db, {teacherId: uid})).data, ids = new Set(students.map(s => s.id));
  const [bill, raw, packs, recs, events, prices, tariffs, sessions] = await Promise.all([
    db.from('profiles').select('billing_enabled').eq('id', uid).maybeSingle().then(r => !r.error && !!(r.data as {billing_enabled?: boolean} | null)?.billing_enabled),
    every<FinLesson>((a, b) => db.from('lessons').select('*').eq('teacher_id', uid).gte('starts_at', since).order('starts_at', {ascending: false}).order('id').range(a, b)),
    loadPackages(s => ids.has(s)),
    every<FinRecord>((a, b) => db.from('payment_records').select('*').order('paid_on', {ascending: false}).order('id').range(a, b)),
    // v126/v139: Preply lessons (given outside Lingavio) and what they earn
    every<FinData['events'][number]>((a, b) => db.from('personal_events').select('id,title,starts_at,ends_at,external_id').eq('owner_id', uid).eq('kind', 'preply').gte('starts_at', since).lt('starts_at', new Date(now + 15 * 86400e3).toISOString()).order('starts_at').order('id').range(a, b)),
    db.from('preply_prices').select('*').eq('owner_id', uid).then(r => (r.error ? [] : r.data || []) as PreplyPrice[]),
    loadTariffs(),
    ids.size ? every<Parameters<typeof activity>[0]['sessions'][number]>((a, b) => db.from('lesson_sessions').select('student_id,started_at,joint_seconds,lesson_id,registered_at').in('student_id', [...ids]).gte('started_at', new Date(activitySince(now)).toISOString()).order('started_at').range(a, b)) : Promise.resolve([])]);
  const names = new Map(students.map(s => [s.id, s.name])), lessons = withTariff(raw, tariffs), records = recs.filter(r => ids.has(r.student_id));
  // without the payment administration only the lessons themselves and Preply count
  const data: FinData = {lessons: bill ? lessons : lessons.map(l => ({...l, payment_status: null})), packages: bill ? packs.packages : [], uses: bill ? packs.uses : [], records: bill ? records : [], events, prices, tariffs, names};
  return {on: bill, now, students, raw, data, ledger: ledger(data, now), activity: activity({lessons, sessions, events, names}, now)};
}
/** null = still loading. */
export function useFinance(): {fin: Finance | null; reload: () => Promise<void>} {
  const {user, canTeach} = useAuth(), uid = canTeach ? user?.id : undefined, kk = 'fin:' + uid, [fin, setFin] = useState<Finance | null>(() => keptOf<Finance>(kk) ?? null);
  const reload = useCallback(async () => { if (uid) setFin(keep(kk, await load(uid))); }, [uid, kk]);
  useEffect(() => { if (!uid) return; let off = false; void load(uid).then(x => { if (!off) setFin(keep(kk, x)); }); return () => { off = true; }; }, [uid, kk]);
  return {fin, reload};
}
