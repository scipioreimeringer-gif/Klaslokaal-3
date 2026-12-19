'use client';
// v88: teacher start screen — what you earned today, this week and this month (value of the lessons you gave, at each
// lesson's own price) + the last 7 days as bars + what is still planned this month. Database only, no AI. Teacher only:
// RLS limits the query to the teacher's own lessons.
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {Coins} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t,locale} from '../lib/i18n';
import {useAuth} from './Auth';
import {earnings,fmtMoney,type BillLesson,type Money} from '../lib/billing';
import {preplyBill,type PreplyPrice} from '../lib/preply';
import {MoneyAmount} from './MoneyAmount';

const main = (m: Money) => Object.entries(m).sort((a, b) => b[1] - a[1])[0]?.[0];
export function Earnings(){
 const {user}=useAuth();const [ls,setLs]=useState<BillLesson[]|null>(null);
 useEffect(()=>{if(!user)return;let off=false;const d=new Date();const from=new Date(d.getFullYear(),d.getMonth(),Math.min(1,d.getDate()-7)).toISOString();
  const to=new Date(d.getFullYear(),d.getMonth()+1,1).toISOString(),db=supabase()!;
  // v126: Preply lessons count too, after commission (nothing before v126.sql)
  const extra=db.from('preply_prices').select('*').eq('owner_id',user.id).then(async p=>{if(p.error||!p.data?.length)return [];const ev=await db.from('personal_events').select('id,title,starts_at,ends_at,external_id').eq('owner_id',user.id).eq('kind','preply').gte('starts_at',from).lt('starts_at',to).limit(1000);
   return (ev.data||[]).map(e=>preplyBill(e,p.data as PreplyPrice[]))},()=>[] as BillLesson[]);
  void db.from('lessons').select('id,student_id,starts_at,ends_at,status,price_cents,currency,payment_status').eq('teacher_id',user.id).gte('starts_at',from).lt('starts_at',to).limit(1000)
   .then(async r=>{const more=await extra;if(!off)setLs([...(r.error?[]:(r.data||[]) as BillLesson[]),...more])});return()=>{off=true}},[user?.id]);// eslint-disable-line react-hooks/exhaustive-deps
 if(!ls)return null;
 const e=earnings(ls),loc=locale();
 if(!e.priced)return <section className="card earn earn-empty"><Coins size={18} aria-hidden/><div><b>{t('Zie wat je verdient')}</b><p className="muted small">{t('Stel een lesprijs in (in een les in de agenda, of vast per leerling bij Betalingen). Dan zie je hier per dag, week en maand wat je verdient.')}</p></div><Link className="button small secondary" href="/betalingen">{t('Lesprijzen instellen')}</Link></section>;
 const cur=main(e.month)||main(e.planned)||main(e.perDay.reduce((m,x)=>({...m,...x.money}),{} as Money))||'EUR';
 const max=Math.max(1,...e.perDay.map(x=>x.money[cur]||0));
 const fmt=(m:Money)=>Object.keys(m).length?<MoneyAmount m={m}/>:fmtMoney({[cur]:0},loc);
 return <section className="card earn" aria-label={t('Verdiend')}>
  <div className="earn-head"><h3><Coins size={17} aria-hidden/> {t('Verdiend')}</h3><Link className="textlink" href="/betalingen">{t('Betalingen')} →</Link></div>
  <div className="earn-figs">
   <div><span>{t('Vandaag')}</span><b>{fmt(e.today)}</b></div>
   <div><span>{t('Deze week')}</span><b>{fmt(e.week)}</b></div>
   <div><span>{t('Deze maand')}</span><b>{fmt(e.month)}</b></div>
   {Object.keys(e.planned).length>0&&<div className="planned"><span>{t('Nog gepland deze maand')}</span><b>{fmtMoney(e.planned,loc)}</b></div>}
  </div>
  <div className="earn-days" role="img" aria-label={t('Verdiend per dag, laatste 7 dagen')}>{e.perDay.map(x=>{const v=x.money[cur]||0;return <div key={x.day} className="earn-day" title={`${new Date(x.day+'T12:00:00').toLocaleDateString(loc,{weekday:'long',day:'numeric',month:'short'})}: ${fmt(x.money)} · ${t('{0} lessen',x.lessons)}`}>
   <i style={{height:Math.max(3,Math.round(v/max*56))+'px'}} className={v?'':'zero'}/><small>{new Date(x.day+'T12:00:00').toLocaleDateString(loc,{weekday:'short'})}</small></div>})}</div>
  {e.unpriced>0&&<p className="muted small">{t('{0} gegeven les(sen) deze maand zonder prijs tellen niet mee.',e.unpriced)}</p>}
 </section>
}
