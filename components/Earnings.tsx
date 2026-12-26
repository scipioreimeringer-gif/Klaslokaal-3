'use client';
// v88 → v164 (owner): the "Verdiend" card on the teacher's start page: what you earned, what is still planned and what you may expect in this
// week, month or year, with a chart. The value of the lessons at their own price, else the student's standard price (the same as in the
// agenda); Preply after commission. Money can be hidden: then the same card shows lesson hours (also for a teacher without prices).
// Database only, no AI. RLS limits the queries to the teacher's own lessons.
import {useEffect,useMemo,useState} from 'react';
import Link from 'next/link';
import {ChevronLeft,ChevronRight,Coins,Eye,EyeOff,TrendingUp} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t,locale} from '../lib/i18n';
import {useAuth} from './Auth';
import {convert,fmtTiny,normCur,sumMoney,withTariff,type Money} from '../lib/billing';
import {before,earnSeries,startOf,type EarnLesson,type Kind} from '../lib/earnChart';
import {preplyBill,type PreplyEvent,type PreplyPrice} from '../lib/preply';
import {MoneyAmount,inView,moneyText,useMoneyView} from './MoneyAmount';
import {CountMoney,Gain,setHideMoney,useGain,useHideMoney,useOnScreen} from './MoneyFx';
import {EarnChart,type Point} from './EarnChart';
import {loadTariffs} from './Payments';

const KINDS:[Kind,string][]=[['week','Week'],['month','Maand'],['year','Jaar']],VIEW='teachy-earn-view';
const main=(m:Money)=>Object.entries(m).sort((a,b)=>b[1]-a[1])[0]?.[0];
type Page<T>=PromiseLike<{data:T[]|null;error:unknown}>;
/** All rows, also when there are more than one answer of the database holds. */
async function every<T>(q:(from:number,to:number)=>Page<T>):Promise<T[]>{const out:T[]=[];for(let i=0;i<8;i++){const r=await q(i*1000,i*1000+999);if(r.error||!r.data)break;out.push(...r.data);if(r.data.length<1000)break}return out}
/** Lessons of one year, with a month before it (to compare) and the week that runs into the next year. */
async function loadYear(uid:string,year:number):Promise<EarnLesson[]>{
 const db=supabase()!,from=new Date(year-1,11,1).toISOString(),to=new Date(year+1,0,8).toISOString();
 const [ls,tr,pre]=await Promise.all([
  every<EarnLesson>((a,b)=>db.from('lessons').select('id,student_id,starts_at,ends_at,status,price_cents,currency,payment_status').eq('teacher_id',uid).gte('starts_at',from).lt('starts_at',to).order('starts_at').order('id').range(a,b) as unknown as Page<EarnLesson>),
  loadTariffs(),
  // v126: Preply lessons count too, after commission (without a price they still count as hours)
  Promise.all([db.from('preply_prices').select('*').eq('owner_id',uid),every<PreplyEvent&{id:string}>((a,b)=>db.from('personal_events').select('id,title,starts_at,ends_at,external_id').eq('owner_id',uid).eq('kind','preply').gte('starts_at',from).lt('starts_at',to).order('starts_at').order('id').range(a,b) as unknown as Page<PreplyEvent&{id:string}>)])
   .then(([p,ev])=>ev.map(e=>({...preplyBill(e,(p.error?[]:p.data||[]) as PreplyPrice[]),preply:true})),()=>[] as EarnLesson[])]);
 return [...withTariff(ls,tr),...pre];
}
const hours=(m:number)=>m%60?t('{0} u {1} min',Math.floor(m/60),m%60):t('{0} u',m/60);
export function Earnings(){
 const {user}=useAuth(),loc=locale(),[kind,setKind]=useState<Kind>('month'),[at,setAt]=useState(()=>Date.now()),[years,setYears]=useState<Record<number,EarnLesson[]>>({});
 const hidden=useHideMoney(),now=Date.now(),thisYear=new Date().getFullYear();
 const year=new Date(kind==='week'?startOf('week',at).getTime()+3*86400e3:at).getFullYear(),ls=years[year];   // a week belongs to the year of its Thursday
 useEffect(()=>{try{const v=localStorage.getItem(VIEW);if(KINDS.some(k=>k[0]===v))setKind(v as Kind)}catch{/* private mode */}},[]);
 useEffect(()=>{if(!user||years[year])return;let off=false;void loadYear(user.id,year).then(x=>{if(!off)setYears(y=>({...y,[year]:x}))});return()=>{off=true}},[user?.id,year]);// eslint-disable-line react-hooks/exhaustive-deps
 const s=useMemo(()=>ls?earnSeries(ls,kind,at):null,[ls,kind,at]),prev=useMemo(()=>ls&&kind!=='year'?before(ls,kind,at):null,[ls,kind,at]);
 const month=useMemo(()=>years[thisYear]?earnSeries(years[thisYear],'month',Date.now()).earned:null,[years,thisYear]);
 const priced=useMemo(()=>Object.values(years).some(y=>y.some(l=>!!l.price_cents)),[years]);
 const curs=useMemo(()=>new Set((ls||[]).flatMap(l=>l.price_cents&&l.currency?[normCur(l.currency)]:[])),[ls]),{fx,to}=useMoneyView(curs.size>1);
 const gain=useGain(user?.id,month),[box,seen]=useOnScreen<HTMLElement>(!!ls);
 if(!Object.keys(years).length)return <section className="card earn earn-wait" aria-busy="true"><div className="loader small"/></section>;
 if(Object.keys(years).length===1&&ls&&!ls.length)return <section className="card earn earn-empty"><Coins size={18} aria-hidden/><div><b>{t('Zie wat je verdient')}</b><p className="muted small">{t('Stel een lesprijs in (in een les in de agenda, of vast per leerling bij Betalingen). Dan zie je hier per dag, week en maand wat je verdient.')}</p></div><Link className="button small secondary" href="/betalingen">{t('Lesprijzen instellen')}</Link></section>;
 const money=priced&&!hidden,cur=main(s?.earned||{})||main(s?.planned||{})||[...curs][0]||'EUR',view=to||(curs.size>1&&fx?'EUR':cur);
 // the chart needs one currency; an amount in another one is converted (≈). Without a rate the numbers are only a size, so no labels
 const size=(m:Money)=>{const v=fx?convert(m,view,fx.rates):null;return v??Object.values(m).reduce((a,b)=>a+b,0)},exact=curs.size<=1||!!fx,about=[...curs].some(c=>c!==view)?'≈':'';
 const fmt=(v:number)=>money?exact?(v?about+fmtTiny({[view]:v},loc):'0'):'':v<60&&v?t('{0} min',Math.round(v)):t('{0} u',(v/60).toLocaleString(loc,{maximumFractionDigits:1}));
 const orZero=(m:Money):Money=>Object.keys(m).length?m:{[cur]:0};
 const from=startOf(kind,at),running=now>=from.getTime()&&now<startOf(kind,at,1).getTime();
 const name=kind==='year'?String(from.getFullYear()):kind==='month'?from.toLocaleDateString(loc,{month:'long',year:'numeric'}):from.toLocaleDateString(loc,{day:'numeric',month:'short'})+' – '+new Date(from.getFullYear(),from.getMonth(),from.getDate()+6).toLocaleDateString(loc,{day:'numeric',month:'short'});
 const go=(n:number)=>setAt(startOf(kind,at,n).getTime()),choose=(k:Kind)=>{setKind(k);setAt(Date.now());try{localStorage.setItem(VIEW,k)}catch{/* private mode */}};
 const canBack=startOf(kind,at,-1).getFullYear()>=thisYear-2,canNext=startOf(kind,at,1).getTime()<new Date(thisYear+1,0,1).getTime()||kind!=='year'&&startOf(kind,at,1).getTime()<now+62*86400e3;
 const points:Point[]=(s?.slots||[]).map(x=>{const d=new Date(x.from);return {label:kind==='month'?String(d.getDate()):kind==='week'?d.toLocaleDateString(loc,{weekday:'short'}):d.toLocaleDateString(loc,{month:'short'}).replace('.','').slice(0,3),
  full:kind==='year'?d.toLocaleDateString(loc,{month:'long',year:'numeric'}):d.toLocaleDateString(loc,{weekday:'long',day:'numeric',month:'long'}),done:money?size(x.earned):x.minutes,todo:money?size(x.planned):x.plannedMinutes,note:x.lessons?(x.lessons===1?t('1 les gegeven'):t('{0} lessen gegeven',x.lessons)):'',past:x.from<=now}});
 const a=s?(money?size(s.own):s.minutes):0,b=s&&money?size(s.preply):0,c=s?(money?size(s.planned):s.plannedMinutes):0,all=a+b+c||1,pct=(v:number)=>({width:v/all*100+'%'});
 const more=s&&prev?(money?size(s.earned)-size(prev.earned):s.minutes-prev.minutes):0,had=prev?(money?size(prev.earned):prev.minutes):0;
 const say=(m:Money)=>moneyText(inView(m,to,fx)),than=(kind==='week'?[t('dan vorige week op dit moment'),t('dan de week ervoor')]:[t('dan vorige maand op dit moment'),t('dan de maand ervoor')])[prev?.partly?0:1];
 const empty=!!s&&!points.some(p=>p.done||p.todo);
 return <section ref={box} className={'earn2'+(seen?' seen':'')} aria-label={money?t('Verdiend'):t('Lesuren')}>
  <div className="earn-total">
   <h3>{money?t('Verdiend'):t('Lesuren')} <small>{name}</small></h3>
   <b className="et-big">{!s?'…':money?(running?<CountMoney key={kind} m={orZero(s.earned)}/>:<MoneyAmount m={orZero(s.earned)}/>):hours(s.minutes)}</b>
   {money&&Object.keys(gain).length>0&&running&&<Gain m={gain} fly={seen}/>}
   {s&&!empty&&<>
    {[a,b,c].filter(Boolean).length>1&&<span className="et-bar" aria-hidden>{([['own',a],['pre',b],['todo',c]] as const).map(([k,v])=>v>0&&<i key={k} className={k} style={pct(v)}/>)}</span>}
    <ul className="et-list">
     {b>0&&a>0&&<li><i className="own" aria-hidden/>{'Lingavio'}<b>{say(s.own)}</b></li>}{b>0&&<li><i className="pre" aria-hidden/>{'Preply'}<b>{say(s.preply)}</b></li>}
     {c>0&&<li><i className="todo" aria-hidden/>{t('Nog gepland')}<b>{money?say(s.planned):hours(s.plannedMinutes)}</b></li>}
     {c>0&&<li className="sum">{t('Verwacht totaal')}<b>{money?say(sumMoney(s.earned,s.planned)):hours(s.minutes+s.plannedMinutes)}</b></li>}
    </ul></>}
   {s&&had>0&&exact&&more>0&&<p className="et-up"><TrendingUp size={15} aria-hidden/> {t('{0} meer',fmt(more))} {than}</p>}
  </div>
  <div className="earn-graph">
   <div className="eg-head">
    <div className="page-tabs eg-kinds" role="group" aria-label={t('Periode')}>{KINDS.map(([k,l])=><button key={k} type="button" aria-pressed={kind===k} onClick={()=>choose(k)}>{t(l)}</button>)}</div>
    <div className="eg-nav"><button type="button" className="iconbtn" aria-label={t('Vorige periode')} title={t('Vorige periode')} disabled={!canBack} onClick={()=>go(-1)}><ChevronLeft size={18}/></button><b aria-live="polite">{name}</b><button type="button" className="iconbtn" aria-label={t('Volgende periode')} title={t('Volgende periode')} disabled={!canNext} onClick={()=>go(1)}><ChevronRight size={18}/></button></div>
    {priced&&<button type="button" className="iconbtn eg-eye" aria-pressed={hidden} aria-label={hidden?t('Bedragen tonen'):t('Bedragen verbergen')} title={hidden?t('Bedragen tonen'):t('Bedragen verbergen')} onClick={()=>setHideMoney(!hidden)}>{hidden?<EyeOff size={18}/>:<Eye size={18}/>}</button>}
   </div>
   {!s?<div className="ec-none"><div className="loader small"/></div>:empty?<p className="ec-none muted">{t('Geen lessen in deze periode.')}</p>:<EarnChart key={kind+from.getTime()+money} points={points} climb={kind==='month'} unit={money?100:60} fmt={fmt} title={(money?t('Verdiend'):t('Lesuren'))+' · '+name}/>}
   <div className="eg-foot"><span><i className="done" aria-hidden/>{money?t('Verdiend'):t('Gegeven')}</span><span><i className="todo" aria-hidden/>{t('Nog gepland')}</span>
    {money&&!!s?.unpriced&&<span>{t('{0} gegeven les(sen) zonder prijs tellen niet mee.',s.unpriced)}</span>}<Link className="textlink" href="/betalingen">{priced?t('Betalingen'):t('Lesprijzen instellen')} →</Link></div>
  </div>
 </section>
}
