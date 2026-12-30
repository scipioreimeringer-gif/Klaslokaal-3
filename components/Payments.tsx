'use client';
// v61: simple payment administration — compact on the lesson card, fuller in the lesson details, a finance card on
// the teacher dashboard and a "Betalingen" page (tariffs, packages, filters). No payments are processed.
import {useCallback,useEffect,useMemo,useState} from 'react';
import {Sel} from './Dropdown';
import Link from 'next/link';
import {Euro,Check,RotateCcw,Package,Wallet} from 'lucide-react';
import {PageIcon} from './PageIcon';
import {keep,keptOf} from '../lib/keep';
import {supabase} from '../lib/supabase';
import {t,locale} from '../lib/i18n';
import {useAuth} from './Auth';
import {fmtPrice,PAY_LABEL,withTariff,type BillLesson,type BillPackage,type PayStatus,type Tariff,normCur} from '../lib/billing';
import {LessonPrice} from './LessonPrice';
import {keepOldPrice} from '../lib/pricing';
import type {Lesson} from '../lib/lessons';
import {lessonsLeft,localDay,within,type FinRecord} from '../lib/finance';
import {useFinance,type Finance} from './useFinance';
import {Amount,CurrencySwitch} from './Figures';
import {MoneyList,moneyView} from './FilterList';
import {useQueryParam} from '../lib/useQuery';
import {toneOf} from '../lib/tone';
import {myPayments,sumPrices,type MyPayments} from '../lib/myPayments';
import {languageName} from '../lib/languages';
import {linkName} from '../lib/family';
import {useMyLanguageCards} from './Languages';
import {Flag} from './Flag';

/** Tiny marker on the lesson card (only when a payment status is known). */
export function PayIcon({status}:{status?:PayStatus|null}){
 if(!status||status==='na')return null;
 return <span className={'pay-ico p-'+status} title={t(PAY_LABEL[status])} aria-label={t(PAY_LABEL[status])}><Euro size={11}/>{status==='paid'?<Check size={10}/>:status==='reported'?'?':''}</span>;
}

export function useBillingEnabled(){const {user,canTeach}=useAuth();const [on,setOn]=useState<boolean|null>(null);
 const load=useCallback(()=>{if(!user||!canTeach){setOn(false);return}void supabase()!.from('profiles').select('billing_enabled').eq('id',user.id).maybeSingle().then(({data,error})=>setOn(!error&&!!(data as {billing_enabled?:boolean}|null)?.billing_enabled))},[user?.id,canTeach]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{load()},[load]);return {on,reload:load}}

/** In the lesson details: teacher confirms / undoes / records lesson outcome; learner reports and sees packages. */
export function LessonPayment({lesson:l,mode,onChanged}:{lesson:Lesson;mode:'teacher'|'student';onChanged:()=>void}){
 const [msg,setMsg]=useState('');const [pk,setPk]=useState<BillPackage[]|null>(null);const [debited,setDebited]=useState<boolean|null>(null);
 useEffect(()=>{const db=supabase()!;void db.rpc('package_balance',{sid:l.student_id}).then(({data,error})=>setPk(error?[]:(data||[]) as BillPackage[]));
  void db.from('lesson_package_uses').select('lesson_id').eq('lesson_id',l.id).maybeSingle().then(({data,error})=>setDebited(error?null:!!data))},[l.id,l.student_id]);
 const run=async(fn:()=>PromiseLike<{error:{message:string}|null}>)=>{setMsg('');const {error}=await fn();if(error){setMsg(error.message);return}onChanged()};
 const db=supabase()!;const ended=Date.parse(l.ends_at)<=Date.now();const left=(pk||[]).reduce((n,p)=>n+Math.max(0,p.remaining),0);
 if(l.payment_status===undefined&&!(pk&&pk.length))return null;                 // v61.sql not run, nothing to show
 const st=l.payment_status||null;
 return <div className="ld-pay">
  <h4>{t('Betaling')}</h4>
  {mode==='teacher'&&<LessonPrice lesson={l} onChanged={onChanged}/>}
  <p className="row small">{st?<span className={'pay-chip p-'+st}>{st==='reported'&&mode==='student'?t('Wacht op bevestiging'):t(PAY_LABEL[st])}</span>:<span className="muted">{t('Onbekend')}</span>}
   {pk&&pk.length>0&&<span className="muted"><Package size={13}/> {t('{0} lessen over in het pakket',left)}{debited?' · '+t('deze les is afgeschreven'):''}</span>}</p>
  {mode==='teacher'?<div className="row">
   {st!=='paid'&&<button className="button small" onClick={()=>void run(()=>db.rpc('set_payment',{p_lesson:l.id,p_status:'paid'}))}><Check size={14}/> {st==='reported'?t('Ontvangst bevestigen'):t('Betaald')}</button>}
   {st==='paid'&&<button className="button small secondary" onClick={()=>void run(()=>db.rpc('set_payment',{p_lesson:l.id,p_status:'open'}))}><RotateCcw size={14}/> {t('Terugdraaien')}</button>}
   {st==='paid'&&!debited&&l.payment_confirmed_at&&<label className="row small">{t('Betaald op')} <PaidOn day={localDay(l.payment_confirmed_at)} save={d=>void run(async()=>{const {error}=await db.rpc('set_lesson_paid_on',{p_lesson:l.id,p_day:d});return {error:error&&{message:sqlFirst(error.message)}}})}/></label>}
   {st!=='na'&&<button className="button small secondary" onClick={()=>void run(()=>db.rpc('set_payment',{p_lesson:l.id,p_status:'na'}))}>{t('Niet van toepassing')}</button>}
   {ended&&l.status==='scheduled'&&<button className="button small secondary" onClick={()=>void run(()=>db.from('lessons').update({status:'completed'}).eq('id',l.id))}>{t('Afgerond')}</button>}
   {l.status==='completed'&&<button className="button small secondary" onClick={()=>void run(()=>db.from('lessons').update({status:'scheduled'}).eq('id',l.id))}>{t('Niet afgerond')}</button>}
   {st!=='paid'&&pk&&left>0&&<button className="button small secondary" onClick={()=>void run(()=>db.rpc('use_credit',{p_lesson:l.id}))}><Package size={14}/> {t('Betalen met tegoed')}</button>}
   {ended&&(l.status==='scheduled'||l.status==='completed')&&<Sel className="field inline" value="" aria-label={t('Afwezigheid')} onChange={e=>{const v=e.target.value;if(v)void run(()=>db.from('lessons').update({status:v}).eq('id',l.id))}}><option value="">{t('Afwezigheid…')}</option><option value="no_show_student">{t('Leerling niet verschenen')}</option><option value="no_show_teacher">{t('Docent niet verschenen')}</option></Sel>}
   {pk&&pk.length>0&&l.status!=='completed'&&l.status!=='scheduled'&&debited===false&&<button className="button small secondary" onClick={()=>void run(()=>db.rpc('package_debit',{p_lesson:l.id,p_on:true}))}><Package size={14}/> {t('Toch afschrijven van pakket')}</button>}
   {debited&&<button className="button small secondary" onClick={()=>void run(()=>db.rpc('package_debit',{p_lesson:l.id,p_on:false}))}>{t('Afschrijving terugdraaien')}</button>}
  </div>:st==='open'&&<button className="button small" onClick={()=>void run(()=>db.rpc('report_payment',{p_lesson:l.id}))}><Wallet size={14}/> {t('Ik heb betaald')}</button>}
  {mode==='student'&&st==='reported'&&<p className="muted small">{t('Je docent bevestigt de ontvangst.')}</p>}
  {msg&&<p className="notice small">{msg}</p>}
 </div>
}

/** v168: the day a payment was really made; it decides in which month it counts. */
function PaidOn({day,save}:{day:string;save:(d:string)=>void}){const [v,setV]=useState(day);useEffect(()=>setV(day),[day]);
 return <input className="field inline paid-on" type="date" value={v} max={localDay(Date.now())} aria-label={t('Betaald op')} title={t('Betaald op')} onChange={e=>setV(e.target.value)} onBlur={()=>{if(v&&v!==day)save(v);else setV(day)}}/>}
const sqlFirst=(m:string)=>/set_paid_on|set_lesson_paid_on|record_refund/.test(m)&&/find|exist|schema cache/i.test(m)?t('Voer eerst supabase/v168.sql uit.'):m;

/** "Betalingen" page: switch on/off, tariffs per student, packages, overview per student and month. */
export function PaymentsPage(){
 const {user}=useAuth();const {on,reload}=useBillingEnabled();const {fin,reload:refresh}=useFinance();const [msg,setMsg]=useState('');
 const view=moneyView(useQueryParam('toon')),period=useQueryParam('periode'),source=useQueryParam('bron');
 const [sid,setSid]=useState('');const [month,setMonth]=useState(()=>localDay(Date.now()).slice(0,7));const [saved,setSaved]=useState<Record<string,Tariff>>({});const [tarOpen,setTarOpen]=useState(false);const [tariffs,setTariffs]=useState<Record<string,{price:string;currency:string;minutes:string;method:string;mode:string}>>({});
 const d=on&&fin?{lessons:fin.raw,students:fin.students,records:fin.data.records}:null;
 useEffect(()=>{if(!fin)return;let off=false;void supabase()!.from('student_billing').select('*').then(({data})=>{if(off)return;const m:typeof tariffs={};const sv:Record<string,Tariff>={};for(const s of fin.students)m[s.id]={price:'',currency:'EUR',minutes:'',method:'',mode:'lesson'};
  for(const b of (data||[]) as {student_id:string;price_cents:number|null;currency:string;default_minutes:number|null;method:string|null;mode:string}[]){m[b.student_id]={price:b.price_cents==null?'':String(b.price_cents/100),currency:b.currency,minutes:b.default_minutes?String(b.default_minutes):'',method:b.method||'',mode:b.mode};sv[b.student_id]=b}setTariffs(m);setSaved(sv)});return()=>{off=true}},[fin]);
 const load=refresh;
 async function toggle(v:boolean){const {error}=await supabase()!.rpc('set_billing_enabled',{p_on:v});if(error){setMsg(/set_billing_enabled/.test(error.message)?t('Voer eerst supabase/v61.sql uit.'):error.message);return}reload();void refresh()}
 async function saveTariff(id:string){const x=tariffs[id];const cents=x.price.trim()?Math.round(parseFloat(x.price.replace(',','.'))*100):null;
  const kept=await keepOldPrice(supabase()!,id,new Date().toISOString());if(kept){setMsg(kept);return}   // v142: past lessons keep the price they had
  const {error}=await supabase()!.from('student_billing').upsert({student_id:id,price_cents:Number.isFinite(cents as number)?cents:null,currency:normCur(x.currency||'EUR').toUpperCase().slice(0,3),default_minutes:x.minutes?+x.minutes:null,method:x.method||null,mode:x.mode,updated_at:new Date().toISOString()},{onConflict:'student_id'});
  setMsg(error?error.message:t('Opgeslagen ✓'));if(!error)void refresh()}
 async function setPaid(id:string){const {error}=await supabase()!.rpc('set_payment',{p_lesson:id,p_status:'paid'});if(error)setMsg(error.message);await load()}
 const lessons=useMemo(()=>fin?withTariff(fin.raw,saved):[],[fin,saved]);
 const rows=useMemo(()=>lessons.filter(l=>l.payment_status&&(!sid||l.student_id===sid)&&localDay(l.starts_at).slice(0,7)===month),[lessons,sid,month]);
 const [regOpen,setRegOpen]=useState(false),[backOpen,setBackOpen]=useState(false);
 async function voidRec(id:string){if(!confirm(t('Deze registratie corrigeren? De lessen worden weer openstaand en het tegoed vervalt. De registratie blijft zichtbaar als gecorrigeerd.')))return;const {error}=await supabase()!.rpc('void_payment',{p_record:id});if(error)setMsg(error.message);await load()}
 async function moveRec(id:string,day:string){const {error}=await supabase()!.rpc('set_paid_on',{p_record:id,p_day:day});setMsg(error?sqlFirst(error.message):t('Opgeslagen ✓'));await load()}
 const loc=locale(),mine=(x:{student:string})=>!sid||x.student===sid,L=fin?.ledger;
 // v168: the same lines as on the dashboard, Preply included
 const s=L?{received:within(L.received,month).filter(mine),given:within(L.given,month).filter(mine),open:L.open.filter(mine),prepaid:L.prepaid.filter(mine)}:null;
 const packs=(fin?.data.packages||[]).map(p=>{const u=fin!.data.uses.filter(x=>x.package_id===p.id);return {...p,remaining:Math.max(0,p.unit_minutes?Math.floor((p.lessons_total*p.unit_minutes-u.reduce((n,x)=>n+(x.minutes||0),0))/p.unit_minutes):p.lessons_total-u.length)}});
 const name=(id:string)=>d?.students.find(x=>x.id===id)?.name||'';
 return <>
  <div className="page-head ph tone-gold"><PageIcon icon={Wallet}/><div><p className="eyebrow-dark">{t('DOCENT')}</p><h1>{t('Betalingen')}</h1><p className="muted">{t('Eenvoudige administratie: er worden geen betalingen verwerkt of facturen verstuurd.')}</p></div>
   {on&&<label className="row small"><input type="checkbox" checked={!!on} onChange={e=>void toggle(e.target.checked)}/> {t('Betalingsadministratie gebruiken')}</label>}</div>
  {msg&&<p className="notice" role="status">{msg}</p>}
  {view&&(fin?<MoneyList fin={fin} view={view} period={period} source={source} reload={refresh}/>:<div className="loader small"/>)}
  {!view&&on===false&&<div className="emptystate ph-empty tone-gold"><Wallet size={30}/><strong>{t('Houd bij wie er betaald heeft')}</strong><p>{t('Uitgeschakeld. Zet het aan om tarieven, betalingen en lespakketten bij te houden. Bestaande lessen krijgen geen betaalstatus.')}</p><button className="button" onClick={()=>void toggle(true)}><Check size={16}/> {t('Betalingen aanzetten')}</button></div>}
  {!view&&on&&!d&&<div className="loader small"/>}
  {!view&&on&&d&&s&&fin&&<>
   <div className="row"><button className="button" onClick={()=>setRegOpen(true)}><Wallet size={15}/> {t('Betaling registreren')}</button><button className="button secondary" onClick={()=>setBackOpen(true)}><RotateCcw size={15}/> {t('Terugbetaling')}</button><Sel className="field inline" value={sid} onChange={e=>setSid(e.target.value)}><option value="">{t('Alle leerlingen')}</option>{d.students.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</Sel>
    <input className="field inline" type="month" value={month} onChange={e=>setMonth(e.target.value)}/></div>
   {/* v115: without a price per lesson nothing can be counted — ask for it right at the top, one field per student */}
   {(()=>{const miss=d.students.filter(x=>!saved[x.id]?.price_cents&&d.lessons.some(l=>l.student_id===x.id&&l.price_cents==null&&l.status!=='cancelled'));
    return miss.length?<section className="card price-ask"><h3><Wallet size={17}/> {t('Wat kost een les?')}</h3><p className="muted">{t('Vul per leerling je prijs per les in. Dan zie je in de agenda en hier wat elke les oplevert. Een les met een eigen prijs houdt die prijs.')}</p>
     <div className="price-ask-list">{miss.slice(0,12).map(x=>{const tr=tariffs[x.id];return tr?<form key={x.id} className="price-ask-row" onSubmit={e=>{e.preventDefault();void saveTariff(x.id)}}><span className={'pa-name tone-'+toneOf(x.id)}>{x.name}</span>
      <input className="field inline" inputMode="decimal" placeholder="45" value={tr.price} onChange={e=>setTariffs(m=>({...m,[x.id]:{...m[x.id],price:e.target.value}}))} aria-label={t('Prijs per les voor {0}',x.name)}/>
      <span className="muted">{tr.currency||'EUR'}</span><button className="button small" disabled={!tr.price.trim()} type="submit"><Check size={14}/> {t('Opslaan')}</button></form>:null})}</div></section>:null})()}
   <dl className="fin-grid card"><div><dt>{t('Ontvangen')}</dt><dd><Amount lines={s.received}/></dd></div><div><dt>{t('Openstaand')}</dt><dd><Amount lines={s.open}/></dd></div>
    <div><dt>{t('Lessen gegeven')}</dt><dd><Amount lines={s.given}/> <small className="muted">({t('{0} lessen',s.given.length)})</small></dd></div><div><dt>{t('Vooruitbetaald')}</dt><dd><Amount lines={s.prepaid}/> <small className="muted">({t('{0} lessen',lessonsLeft(s.prepaid).toLocaleString(loc))})</small></dd></div></dl>
   <div className="row"><CurrencySwitch/></div>
   <section className="card"><h3>{t('Lessen')}</h3>{rows.length?<table className="pay-table"><tbody>{rows.map(l=><tr key={l.id}><td>{new Date(l.starts_at).toLocaleDateString(loc,{day:'numeric',month:'short'})}</td><td>{name(l.student_id)}</td><td>{fmtPrice(l.price_cents,l.currency,loc)}</td>
    {l.status==='cancelled'&&l.payment_status!=='paid'?<><td><span className="muted small">{t('Geannuleerd')}</span></td><td/></>:<><td><span className={'pay-chip p-'+l.payment_status}>{t(PAY_LABEL[l.payment_status as PayStatus])}</span></td><td>{(l.payment_status==='open'||l.payment_status==='reported')&&<button className="button small secondary" onClick={()=>void setPaid(l.id)}><Check size={13}/> {t('Betaald')}</button>}</td></>}</tr>)}</tbody></table>:<p className="muted small">{t('Geen lessen met een betaalstatus in deze maand.')}</p>}</section>
   {regOpen&&<RegisterPayment data={fin} initial={sid} onClose={()=>setRegOpen(false)} onSaved={()=>{setRegOpen(false);void load()}}/>}
   {backOpen&&<RegisterRefund data={fin} initial={sid} onClose={()=>setBackOpen(false)} onSaved={()=>{setBackOpen(false);void load()}}/>}
   <section className="card"><h3>{t('Per leerling')}</h3><table className="pay-table"><thead><tr><th>{t('Leerling')}</th><th>{t('Betaald')}</th><th>{t('Onbetaald')}</th><th>{t('Afgerond')}</th><th>{t('Vooruit betaald')}</th><th>{t('Tegoed')}</th></tr></thead><tbody>{d.students.filter(x=>!sid||x.id===sid).map(x=>{const ls=d.lessons.filter(l=>l.student_id===x.id&&l.status!=='cancelled'),now=Date.now();
    return <tr key={x.id}><td>{x.name}</td><td>{ls.filter(l=>l.payment_status==='paid').length}</td><td>{ls.filter(l=>(l.payment_status==='open'||l.payment_status==='reported')&&Date.parse(l.starts_at)<=now).length}</td><td>{ls.filter(l=>l.status==='completed').length}</td><td>{ls.filter(l=>l.payment_status==='paid'&&Date.parse(l.starts_at)>now).length}</td><td>{packs.filter(p=>p.student_id===x.id).reduce((n,p)=>n+Math.max(0,p.remaining),0)}</td></tr>})}</tbody></table></section>
   <section className="card"><h3>{t('Geregistreerde betalingen')}</h3>{d.records.filter(r=>!sid||r.student_id===sid).length?<table className="pay-table"><tbody>{d.records.filter(r=>!sid||r.student_id===sid).map(r=><tr key={r.id} className={r.voided_at?'muted':''}><td>{r.voided_at?new Date(r.paid_on+'T12:00:00').toLocaleDateString(loc,{day:'numeric',month:'short',year:'numeric'}):<PaidOn day={r.paid_on} save={x=>void moveRec(r.id,x)}/>}</td><td>{name(r.student_id)}</td><td>{r.amount_cents!=null&&r.currency?fmtPrice(r.refund?-r.amount_cents:r.amount_cents,r.currency,loc):'—'}</td><td>{r.refund?t('Terugbetaling'):t('{0} lessen',d.lessons.filter(l=>(l as {payment_record_id?:string}).payment_record_id===r.id).length)}{r.credit_lessons?' · '+t('tegoed {0}',r.credit_lessons):''}</td><td className="muted small">{r.note||''}</td><td>{r.voided_at?<span className="muted small">{t('gecorrigeerd')}</span>:<button className="button small secondary" onClick={()=>void voidRec(r.id)}>{t('Corrigeren')}</button>}</td></tr>)}</tbody></table>:<p className="muted small">{t('Nog geen betalingen geregistreerd.')}</p>}</section>
   <details className="card" id="tarieven" open={tarOpen||undefined}><summary onClick={e=>{e.preventDefault();setTarOpen(o=>!o)}}><strong>{t('Tarieven en lespakketten')}</strong></summary>
    {d.students.filter(x=>!sid||x.id===sid).map(x=>{const tr=tariffs[x.id];if(!tr)return null;const up=(k:keyof typeof tr,v:string)=>setTariffs(m=>({...m,[x.id]:{...m[x.id],[k]:v}}));const pks=packs.filter(p=>p.student_id===x.id);
     return <div key={x.id} className="tariff-row"><strong>{x.name}</strong>
      <input className="field inline" inputMode="decimal" placeholder={t('Prijs')} value={tr.price} onChange={e=>up('price',e.target.value)} aria-label={t('Prijs per les')}/>
      <input className="field inline" maxLength={3} value={tr.currency} onChange={e=>up('currency',e.target.value.toUpperCase())} aria-label={t('Valuta')} style={{width:60}}/>
      <input className="field inline" type="number" placeholder={t('min')} value={tr.minutes} onChange={e=>up('minutes',e.target.value)} aria-label={t('Standaard lesduur')} style={{width:70}}/>
      <input className="field inline" placeholder={t('Betaalmethode')} value={tr.method} onChange={e=>up('method',e.target.value)}/>
      <Sel className="field inline" value={tr.mode} onChange={e=>up('mode',e.target.value)} aria-label={t('Betaling per')}><option value="lesson">{t('Per les')}</option><option value="package">{t('Pakket')}</option><option value="month">{t('Per maand')}</option></Sel>
      <button className="button small secondary" onClick={()=>void saveTariff(x.id)}>{t('Opslaan')}</button>
      <Link className="button small secondary" href={'/leerlingen?student='+encodeURIComponent(x.id)}><Package size={13}/> {t('Pakket registreren')}</Link>
      {pks.length>0&&<span className="muted small">{pks.map(p=>t('{0} van {1} over',p.remaining,p.lessons_total)+(p.paid_at?'':' · '+t('nog niet betaald'))).join(' · ')}</span>}</div>})}
   </details></>}
 </>
}

/** v63: one registration for several lessons (past or future), optional amount, date, note and/or a credit in lessons. */
function RegisterPayment({data,initial,onClose,onSaved}:{data:Finance;initial:string;onClose:()=>void;onSaved:()=>void}){
 const [sid,setSid]=useState(initial||data.students[0]?.id||'');const [sel,setSel]=useState<Set<string>>(new Set());const [amount,setAmount]=useState('');const [cur,setCur]=useState('EUR');
 const [day,setDay]=useState(()=>localDay(Date.now()));const [note,setNote]=useState('');const [credit,setCredit]=useState('');const [msg,setMsg]=useState('');const [saving,setSaving]=useState(false);
 const loc=locale();const open=data.raw.filter(l=>l.student_id===sid&&l.status!=='cancelled'&&l.payment_status!=='paid').sort((a,b)=>a.starts_at.localeCompare(b.starts_at));
 async function save(){const cents=amount.trim()?Math.round(parseFloat(amount.replace(',','.'))*100):null;setSaving(true);setMsg('');
  const {error}=await supabase()!.rpc('record_payment',{p_student:sid,p_lessons:[...sel],p_amount_cents:Number.isFinite(cents as number)?cents:null,p_currency:cur.toUpperCase().slice(0,3)||'EUR',p_paid_on:day,p_note:note||null,p_credit:Math.max(0,Math.min(200,parseInt(credit)||0))});
  setSaving(false);if(error){setMsg(/Already paid/.test(error.message)?t('Deze lessen zijn al betaald.'):/Nothing/.test(error.message)?t('Kies lessen of vul een tegoed in.'):/record_payment/.test(error.message)?t('Voer eerst supabase/v63.sql uit.'):error.message);return}onSaved()}
 return <div className="modal-scrim" onClick={onClose}><div className="modal card lesson-form" role="dialog" aria-modal="true" aria-label={t('Betaling registreren')} onClick={e=>e.stopPropagation()}>
  <h3>{t('Betaling registreren')}</h3>
  <label className="stack"><span className="label">{t('Leerling')}</span><Sel className="field" value={sid} onChange={e=>{setSid(e.target.value);setSel(new Set())}}>{data.students.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</Sel></label>
  <div className="stack"><span className="label">{t('Lessen')}</span>{open.length?<div className="pay-pick">{open.map(l=><label key={l.id} className="row small"><input type="checkbox" checked={sel.has(l.id)} onChange={e=>{const n=new Set(sel);if(e.target.checked)n.add(l.id);else n.delete(l.id);setSel(n)}}/> {new Date(l.starts_at).toLocaleDateString(loc,{weekday:'short',day:'numeric',month:'short'})}{Date.parse(l.starts_at)>Date.now()?' · '+t('toekomstig'):''}{l.status==='completed'?' · '+t('afgerond'):''}{l.payment_status==='reported'?' · '+t('gemeld door leerling'):''}</label>)}</div>:<p className="muted small">{t('Geen onbetaalde lessen.')}</p>}</div>
  <div className="grid2"><label className="stack"><span className="label">{t('Bedrag (optioneel)')}</span><input className="field" inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)}/></label>
   <label className="stack"><span className="label">{t('Valuta')}</span><input className="field" maxLength={3} value={cur} onChange={e=>setCur(e.target.value.toUpperCase())}/></label>
   <label className="stack"><span className="label">{t('Betaaldatum')}</span><input className="field" type="date" value={day} onChange={e=>setDay(e.target.value)}/></label>
   <label className="stack"><span className="label">{t('Tegoed in lessen (optioneel)')}</span><input className="field" type="number" min={0} max={200} value={credit} onChange={e=>setCredit(e.target.value)} placeholder={t('voor lessen die nog niet gepland zijn')}/></label></div>
  <label className="stack"><span className="label">{t('Notitie (optioneel)')}</span><input className="field" maxLength={500} value={note} onChange={e=>setNote(e.target.value)}/></label>
  {msg&&<p className="notice" role="alert">{msg}</p>}
  <div className="row"><button className="button" disabled={saving||(!sel.size&&!(parseInt(credit)>0))} onClick={()=>void save()}>{saving?t('Opslaan…'):t('Registreren')}</button><button className="button secondary" onClick={onClose}>{t('Annuleren')}</button></div>
 </div></div>
}

/** v168: money paid back. It stays in the list and counts minus in "Ontvangen" on its own day. */
function RegisterRefund({data,initial,onClose,onSaved}:{data:Finance;initial:string;onClose:()=>void;onSaved:()=>void}){
 const [sid,setSid]=useState(initial||data.students[0]?.id||''),[of,setOf]=useState(''),[amount,setAmount]=useState(''),[cur,setCur]=useState('EUR'),[day,setDay]=useState(()=>localDay(Date.now())),[note,setNote]=useState(''),[msg,setMsg]=useState(''),[saving,setSaving]=useState(false);
 const loc=locale(),pays=data.data.records.filter((r:FinRecord)=>r.student_id===sid&&!r.voided_at&&!r.refund&&r.amount_cents),cents=amount.trim()?Math.round(parseFloat(amount.replace(',','.'))*100):0;
 async function save(){if(!(cents>0)||!/^[A-Z]{3}$/.test(normCur(cur))||!day){setMsg(t('Vul een geldig bedrag in.'));return}setSaving(true);setMsg('');
  const {error}=await supabase()!.rpc('record_refund',{p_student:sid,p_amount_cents:cents,p_currency:normCur(cur),p_day:day,p_note:note||null,p_of:of||null});setSaving(false);
  if(error){setMsg(/Refund too high/.test(error.message)?t('Dit is meer dan er voor deze betaling is ontvangen.'):sqlFirst(error.message));return}onSaved()}
 return <div className="modal-scrim" onClick={onClose}><div className="modal card lesson-form" role="dialog" aria-modal="true" aria-label={t('Terugbetaling')} onClick={e=>e.stopPropagation()}>
  <h3>{t('Terugbetaling')}</h3><p className="muted small">{t('Lingavio maakt geen geld over. Je legt hier alleen vast wat je zelf hebt terugbetaald.')}</p>
  <label className="stack"><span className="label">{t('Leerling')}</span><Sel className="field" value={sid} onChange={e=>{setSid(e.target.value);setOf('')}}>{data.students.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</Sel></label>
  {pays.length>0&&<label className="stack"><span className="label">{t('Voor welke betaling (optioneel)')}</span><Sel className="field" value={of} onChange={e=>{const r=pays.find(x=>x.id===e.target.value);setOf(e.target.value);if(r?.currency)setCur(r.currency)}}><option value="">{t('Niet gekoppeld')}</option>{pays.map(r=><option key={r.id} value={r.id}>{new Date(r.paid_on+'T12:00:00').toLocaleDateString(loc,{day:'numeric',month:'short',year:'numeric'})+' · '+fmtPrice(r.amount_cents,r.currency,loc)}</option>)}</Sel></label>}
  <div className="grid2"><label className="stack"><span className="label">{t('Bedrag')}</span><input className="field" inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)}/></label>
   <label className="stack"><span className="label">{t('Valuta')}</span><input className="field" maxLength={3} value={cur} disabled={!!of} onChange={e=>setCur(e.target.value.toUpperCase())}/></label>
   <label className="stack"><span className="label">{t('Terugbetaald op')}</span><input className="field" type="date" value={day} max={localDay(Date.now())} onChange={e=>setDay(e.target.value)}/></label></div>
  <label className="stack"><span className="label">{t('Notitie (optioneel)')}</span><input className="field" maxLength={500} value={note} onChange={e=>setNote(e.target.value)}/></label>
  {msg&&<p className="notice" role="alert">{msg}</p>}
  <div className="row"><button className="button" disabled={saving||!sid} onClick={()=>void save()}>{saving?t('Opslaan…'):t('Registreren')}</button><button className="button secondary" onClick={onClose}>{t('Annuleren')}</button></div>
 </div></div>
}

/** v63: the learner's own payments (only own data): open / waiting for confirmation / paid, credit, history. */
/** page = everything · mini (v174, Overzicht) = the last two with their status and a link to the page. */
export function StudentPayments({page,dueOnly}:{page?:boolean;/** v198: the dashboard only names lessons that still have to be paid */dueOnly?:boolean}){const {user,studentLinks}=useAuth();const kk='mypay:'+user?.id;const [d,setD]=useState<{lessons:BillLesson[];credit:number;hist:{id:string;paid_on:string;amount_cents:number|null;currency:string|null;lessons:number;credit_lessons:number;voided:boolean}[]}|null>(()=>keptOf(kk)??null);const [msg,setMsg]=useState('');const [state,setState]=useState<'load'|'ok'|'error'>('load');
 const load=useCallback(async()=>{if(!user)return;if(!studentLinks.length){setState('ok');return}const db=supabase()!;const ids=studentLinks.map(s=>s.id);
  const l=await db.from('lessons').select('*').in('student_id',ids).not('payment_status','is',null).order('starts_at',{ascending:false}).limit(60);if(l.error){setD(null);setState('error');return}
  const credit=(await Promise.all(ids.map(id=>db.rpc('package_balance',{sid:id}).then(r=>((r.data||[]) as {remaining:number}[]).reduce((n,p)=>n+Math.max(0,p.remaining),0))))).reduce((a,b)=>a+b,0);
  const hist=(await Promise.all(ids.map(id=>db.rpc('my_payment_history',{sid:id}).then(r=>(r.error?[]:r.data||[]) as NonNullable<typeof d>['hist'])))).flat();
  setD(keep(kk,{lessons:(l.data||[]) as BillLesson[],credit,hist}));setState('ok')},[user?.id,studentLinks.length]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{void load()},[load]);
 if(!d||(!d.lessons.length&&!d.credit&&!d.hist.length))return !page?null:state==='load'?<div className="loader small"/>:<div className="emptystate"><Wallet size={30}/><strong>{state==='error'?t('Betalingen laden is niet gelukt. Vernieuw de pagina.'):t('Nog geen betalingen')}</strong></div>;const loc=locale();const now=Date.now();
 const m=myPayments(d.lessons,now),due=m.due;
 if(dueOnly)return due.length?<Link className="pay-notice pay-due" href="/betalingen"><Wallet size={16}/> <span>{due.length===1?t('1 les nog niet betaald.'):t('{0} lessen nog niet betaald.',due.length)}</span> <b>{t('Alle betalingen')} →</b></Link>:null;
 async function report(id:string){const {error}=await supabase()!.rpc('report_payment',{p_lesson:id});setMsg(error?error.message:t('Gemeld. Je docent bevestigt de ontvangst.'));await load()}
 return <section className="my-pay">
  <div className={'mp-sum '+(due.length?'tone-gold':'tone-green')}><span className="mp-ic" aria-hidden>{due.length?<Wallet size={26}/>:<Check size={28}/>}</span>
   <div><small>{due.length?t('Nu te betalen'):t('Mijn betalingen')}</small><b>{due.length?priceSum(due,loc)||(due.length===1?t('1 les'):t('{0} lessen',due.length)):t('Alles is betaald')}</b>
    <span>{due.length?(due.length===1?t('1 les nog niet betaald.'):t('{0} lessen nog niet betaald.',due.length)):m.waiting.length?t('Je docent bevestigt nog een betaling.'):t('Je hoeft nu niets te doen.')}</span></div>
   {d.credit>0&&<p className="mp-credit"><Package size={16}/> {t('Vooruitbetaald tegoed: {0} lessen',d.credit)}</p>}</div>
  {msg&&<p className="notice" role="status">{msg}</p>}
  <PayGroups m={m} report={report}/>
  {d.hist.length>0&&<details className="card mp-hist"><summary>{t('Betalingsgeschiedenis')}</summary><ul className="mem-list">{d.hist.map(h=><li key={h.id} className={h.voided?'muted':''}>{new Date(h.paid_on+'T12:00:00').toLocaleDateString(loc,{day:'numeric',month:'short',year:'numeric'})} · {h.amount_cents!=null&&h.currency?fmtPrice(h.amount_cents,h.currency,loc)+' · ':''}{t('{0} lessen',h.lessons)}{h.credit_lessons?' · '+t('tegoed {0}',h.credit_lessons):''}{h.voided?' · '+t('gecorrigeerd'):''}</li>)}</ul></details>}
 </section>}
const priceSum=(l:BillLesson[],loc:string)=>Object.entries(sumPrices(l)).map(([c,n])=>fmtPrice(n,c,loc)).join(' + ');
function PayGroups({m,report}:{m:MyPayments;report:(id:string)=>Promise<void>}){
 const {cards}=useMyLanguageCards();const code=(id:string)=>cards.find(c=>c.relations.some(r=>r.id===id))?.code||'';
 return <>
  <PayGroup code={code} title={t('Nu te betalen')} list={m.due} onPaid={report}/>
  <PayGroup code={code} title={t('Wacht op bevestiging')} list={m.waiting}/>
  <PayGroup code={code} title={t('Komende lessen')} note={t('Deze hoef je nu nog niet te betalen. Heb je al betaald, dan kun je dat hier melden.')} list={m.coming} onPaid={report} quiet/>
  <PayGroup code={code} title={t('Betaald')} list={m.paid} short/>
 </>
}
/** v214: one group of the learner's own lessons; long lists of paid lessons are folded. */
function PayGroup({code,title,note,list,onPaid,quiet,short}:{code:(id:string)=>string;title:string;note?:string;list:BillLesson[];onPaid?:(id:string)=>Promise<void>;quiet?:boolean;short?:boolean}){
 const {studentLinks}=useAuth(),[all,setAll]=useState(false),[busy,setBusy]=useState('');const loc=locale();if(!list.length)return null;
 const show=short&&!all?list.slice(0,5):list;
 return <section className="card mp-group"><h2>{title} <small>{list.length}</small></h2>{note&&<p className="muted small">{note}</p>}
  <ul>{show.map(l=>{const c=code(l.student_id),who=linkName(studentLinks.find(x=>x.id===l.student_id));return <li key={l.id}>
   <span className="mp-day" aria-hidden><i>{new Date(l.starts_at).toLocaleDateString(loc,{month:'short'}).replace('.','')}</i><b>{new Date(l.starts_at).getDate()}</b></span>
   <span className="grow"><b>{c?<><Flag code={c} size={16}/> {languageName(c)}</>:t('Les')}</b><small><span className="mp-long">{new Date(l.starts_at).toLocaleDateString(loc,{weekday:'long',day:'numeric',month:'long'})}</span><span className="mp-short" aria-hidden>{new Date(l.starts_at).toLocaleDateString(loc,{weekday:'long'})}</span>{who?' · '+who:''}</small></span>
   <span className="mp-price">{fmtPrice(l.price_cents,l.currency,loc)}</span>
   {l.payment_status==='paid'?<span className="pay-chip p-paid"><Check size={13} aria-hidden/> {t('Betaald')}</span>:l.payment_status==='reported'?<span className="pay-chip p-reported">{t('Wacht op bevestiging')}</span>
    :onPaid&&<button className={'button small'+(quiet?' secondary':'')} disabled={!!busy} onClick={()=>{setBusy(l.id);void onPaid(l.id).finally(()=>setBusy(''))}}>{t('Ik heb betaald')}</button>}</li>})}</ul>
  {short&&list.length>5&&<button type="button" className="linklike" onClick={()=>setAll(!all)}>{all?t('Minder tonen'):t('Alle {0} tonen',list.length)}</button>}</section>
}
