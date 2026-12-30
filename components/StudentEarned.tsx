'use client';
// v239 (owner): what the teacher earned with this learner, as one figure next to lessons, words and homework. The value of the lessons
// given, the same calculation as "Lessen gegeven" on Betalingen (lib/finance.ts). Only on the teacher's page. Database only, no AI.
import {useEffect, useState} from 'react';
import {Coins} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t} from '../lib/i18n';
import {earnedFrom, type FinLesson, type FinPackage, type FinUse} from '../lib/finance';
import type {Tariff} from '../lib/billing';
import type {StudentRecord} from '../lib/data';
import {Amount} from './Figures';
import {useHideMoney} from './MoneyFx';
import {every} from './useFinance';

/** Every lesson ever, not only the last year. Throws when something could not be read: half an amount is a wrong amount. */
async function load(ids: string[]) {
  const db = supabase()!;
  const [lessons, packages, bill] = await Promise.all([
    every<FinLesson>((a, b) => db.from('lessons').select('*').in('student_id', ids).order('starts_at').order('id').range(a, b), true),
    every<FinPackage>((a, b) => db.from('lesson_packages').select('*').in('student_id', ids).order('id').range(a, b), true),
    db.from('student_billing').select('student_id,price_cents,currency').in('student_id', ids)]);
  if (bill.error) throw bill.error;
  const uses = packages.length ? await every<FinUse>((a, b) => db.from('lesson_package_uses').select('*').in('package_id', packages.map(p => p.id)).order('lesson_id').range(a, b), true) : [];
  return earnedFrom(lessons, packages, uses, Object.fromEntries(((bill.data || []) as ({student_id: string} & Tariff)[]).map(x => [x.student_id, x])));
}
/** Brothers and sisters have their lessons together, on the profile of one of them: then it is the amount of both, and it says so. */
export function StudentEarned({student, siblings}: {student: StudentRecord; siblings: StudentRecord[]}) {
  const [x, setX] = useState<ReturnType<typeof earnedFrom> | null | 'error'>(null), [show, setShow] = useState(false), hidden = useHideMoney() && !show;
  const ids = [student.id, ...siblings.map(s => s.id)].join(',');
  useEffect(() => { let off = false; setX(null); load(ids.split(',')).then(r => { if (!off) setX(r); }, () => { if (!off) setX('error'); }); return () => { off = true; }; }, [ids]);
  const ok = x && x !== 'error' ? x : null, none = !!ok && ok.lessons > 0 && ok.unpriced === ok.lessons;
  const notes = [siblings.length > 0 && t('samen met {0}', siblings.map(s => s.name).join(' & ')), none ? t('nog geen lesprijs') : !!ok?.unpriced && t('{0} zonder prijs', ok.unpriced)].filter(Boolean);
  return <div className="fact fact-money" title={x === 'error' ? t('Er ging iets mis. Probeer het opnieuw.') : t('De waarde van alle gegeven lessen, ook uit een pakket. Zonder lessen via Preply.')}><Coins size={15} aria-hidden/>
    <strong>{x === null ? '…' : !ok || none ? '—' : hidden ? <button type="button" className="fact-show" aria-label={t('Bedragen tonen')} title={t('Bedragen tonen')} onClick={() => setShow(true)}>•••</button> : <Amount m={ok.money} short/>}</strong>
    <span>{[t('verdiend'), ...notes].join(' · ')}</span></div>;
}
