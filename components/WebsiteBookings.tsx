'use client';
// v130: trial lessons booked on the teacher's own website. One click on "Betaald" makes a lesson final; a reservation
// that is not paid in time lapses by itself. All decisions go through checked database functions.
// v134: one big switch, bookings as cards with the level, times as blocks to tap, payment details optional.
import {useCallback,useEffect,useState} from 'react';
import {AlertTriangle,CalendarHeart,Check,Mail,Plus,X,Globe} from 'lucide-react';
import {PageIcon} from './PageIcon';
import {supabase} from '../lib/supabase';
import {authFetch} from '../lib/authFetch';
import {t,locale} from '../lib/i18n';
import {fmtPrice} from '../lib/billing';
import {timeZones,browserTimeZone} from '../lib/lessons';
import {Sel} from './Dropdown';
import {PAY_LATER,type Block,type BookingSettings} from '../lib/booking/core';
import {firstSettings,parseBlocks,showBlocks} from '../lib/booking/form';

type Status='pending'|'reported'|'confirmed'|'expired'|'declined'|'cancelled';
type Booking={id:string;first_name:string;last_name:string;email:string;level:string;goal:string;starts_at:string;ends_at:string;status:Status;payment_due:string;price_cents:number;currency:string;clash:boolean;mail_error:string|null};
type Setup={server:boolean;mail:boolean|'owner';calendar:boolean};
const statusText=(s:Status)=>({pending:t('Wacht op betaling'),reported:t('Zegt betaald te hebben'),confirmed:t('Staat vast'),expired:t('Vervallen'),declined:t('Afgewezen'),cancelled:t('Geannuleerd')})[s];
const CHIP:Record<Status,string>={pending:'p-open',reported:'p-reported',confirmed:'p-paid',expired:'',declined:'',cancelled:''};
const moment=(iso:string,tz:string)=>new Date(iso).toLocaleString(locale(),{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:tz});
function problem(m:string){
 if(/booking_admin_|booking_settings/.test(m))return t('Voer eerst supabase/v130.sql uit.');
 if(/PAYMENT_INFO/.test(m))return t('Vul eerst in hoe leerlingen kunnen betalen.');
 if(/slug_key|unique/.test(m))return t('Dit webadres is al in gebruik.');
 if(/GONE/.test(m))return t('Deze reservering is al vervallen of geannuleerd.');
 return t('Opslaan is niet gelukt. Controleer de ingevulde gegevens.');
}

function Row({b,tz,busy,later,onDecide}:{b:Booking;tz:string;busy:boolean;later:boolean;onDecide:(b:Booking,a:'paid'|'decline')=>void}){
 const waiting=b.status==='pending'||b.status==='reported',d=new Date(b.starts_at),part=(o:Intl.DateTimeFormatOptions)=>d.toLocaleString(locale(),{...o,timeZone:tz});
 return <li className={'wb-card'+(waiting?' new':'')}>
  <div className="wb-date" aria-hidden><small>{part({weekday:'short'})}</small><b>{part({day:'numeric'})}</b><small>{part({month:'short'})}</small></div>
  <div className="wb-body"><div className="wb-name"><strong>{b.first_name} {b.last_name}</strong>{b.level&&<span className="wb-level">{b.level}</span>}<span className={'pay-chip '+CHIP[b.status]}>{statusText(b.status)}</span></div>
   <p><span className="sr-only">{moment(b.starts_at,tz)} </span><b>{part({hour:'2-digit',minute:'2-digit'})}</b> · {fmtPrice(b.price_cents,b.currency,locale())} · <a href={'mailto:'+b.email}>{b.email}</a></p>
   {b.goal&&<p className="wb-goal">{b.goal}</p>}
   {b.status==='pending'&&<p className="small muted">{later?t('Laat de leerling weten hoe je betaald wilt worden.')+' ':''}{t('Vervalt vanzelf: {0}',moment(b.payment_due,tz))}</p>}
   {b.status==='reported'&&<p className="small">{t('Controleer of het geld binnen is. Deze reservering vervalt niet vanzelf.')}</p>}
   {b.clash&&<p className="small danger-text" role="alert"><AlertTriangle size={13}/> {t('Let op: op dit moment staat ook een Preply-les.')}</p>}
   {b.mail_error&&<p className="small danger-text">{t('Een e-mail over deze boeking is niet verstuurd.')}</p>}
   <div className="row wb-acts">
    {waiting&&<button type="button" className="button small" disabled={busy} onClick={()=>onDecide(b,'paid')}><Check size={14}/> {t('Betaald')}</button>}
    {waiting&&<a className="button small secondary" href={`mailto:${b.email}?subject=${encodeURIComponent('Proefles Nederlands')}`}><Mail size={14}/> {t('E-mail sturen')}</a>}
    {waiting&&<button type="button" className="linklike small" disabled={busy} onClick={()=>onDecide(b,'decline')}>{t('Afwijzen')}</button>}
    {b.status==='confirmed'&&Date.parse(b.ends_at)>Date.now()&&<button type="button" className="linklike small" disabled={busy} onClick={()=>onDecide(b,'decline')}>{t('Annuleren')}</button>}</div></div>
 </li>
}

const DAYS=[1,2,3,4,5,6,7];
const dayName=(d:number)=>new Date(Date.UTC(2024,0,d)).toLocaleDateString(locale(),{weekday:'long',timeZone:'UTC'}); // 1 Jan 2024 = Monday
const dateText=(d:string)=>new Date(d+'T00:00:00Z').toLocaleDateString(locale(),{day:'numeric',month:'short',timeZone:'UTC'});
/** The times of one day as blocks: tap × to remove, "+" to add. */
function Times({blocks,label,onChange}:{blocks:Block[];label:string;onChange:(b:Block[])=>void}){
 const [add,setAdd]=useState<Block|null>(null);const [bad,setBad]=useState(false);
 const put=()=>{const n=add&&add.s&&add.e?parseBlocks(showBlocks([...blocks,add])):null;if(!n){setBad(true);return}setBad(false);setAdd(null);onChange(n)};
 return <div className="wb-times">
  {blocks.map(b=><span className="wb-time" key={b.s}>{b.s} – {b.e}<button type="button" aria-label={t('Verwijderen')+': '+label+' '+b.s} onClick={()=>onChange(blocks.filter(x=>x!==b))}><X size={14}/></button></span>)}
  {!blocks.length&&!add&&<span className="muted small">{t('Gesloten')}</span>}
  {add?<span className="wb-add"><input className="field" type="time" aria-label={t('Van')} autoFocus value={add.s} onChange={e=>setAdd({...add,s:e.target.value})}/> – <input className="field" type="time" aria-label={t('Tot')} value={add.e} onChange={e=>setAdd({...add,e:e.target.value})}/>
    <button type="button" className="button small" onClick={put}>{t('Toevoegen')}</button><button type="button" className="iconbtn" aria-label={t('Annuleren')} onClick={()=>{setAdd(null);setBad(false)}}><X size={15}/></button></span>
   :<button type="button" className="wb-plus" aria-label={t('Tijd toevoegen')+': '+label} title={t('Tijd toevoegen')} onClick={()=>setAdd({s:'',e:''})}><Plus size={15}/></button>}
  {bad&&<small className="danger-text" role="alert">{t('Deze tijd klopt niet of valt over een andere tijd heen.')}</small>}
 </div>
}

function Settings({initial,isNew,setup,waiting,onSaved,children}:{initial:BookingSettings;isNew:boolean;setup:Setup|null;waiting:number;onSaved:()=>void;children:React.ReactNode}){
 const [s,setS]=useState<BookingSettings>(()=>({...initial,payment_info:initial.payment_info===PAY_LATER?'':initial.payment_info}));const [price,setPrice]=useState(String(initial.price_cents/100).replace('.',','));
 const [dirty,setDirty]=useState(false);const [day,setDay]=useState({from:'',to:''});const [busy,setBusy]=useState(false);const [msg,setMsg]=useState('');const zones=timeZones();
 const set=<K extends keyof BookingSettings>(k:K,v:BookingSettings[K])=>{setS(o=>({...o,[k]:v}));setDirty(true);setMsg('')};
 async function save(enabled=s.enabled){
  const cents=Math.round(parseFloat(price.replace(',','.'))*100);
  if(!Number.isFinite(cents)||cents<0){setMsg(t('Vul een geldig bedrag in.'));return}
  if(!/^[a-z0-9-]{3,40}$/.test(s.slug)){setMsg(t('Het webadres mag alleen kleine letters, cijfers en streepjes hebben (minstens 3).'));return}
  setBusy(true);setMsg('');const {error}=await supabase()!.rpc('booking_admin_save',{p:{...s,enabled,price_cents:cents,payment_info:s.payment_info.trim()||PAY_LATER,notify_email:s.notify_email||''}});setBusy(false);
  if(error){setMsg(problem(error.message));return}setS(o=>({...o,enabled}));setDirty(false);setMsg(t('Opgeslagen.'));onSaved()}
 const num=(k:'minutes'|'buffer_minutes'|'step_minutes'|'min_notice_hours'|'max_days'|'pay_hours'|'pay_before_hours'|'change_hours',label:string)=><label className="stack" key={k}><span className="label">{label}</span><input className="field" type="number" min={0} value={s[k]} onChange={e=>set(k,+e.target.value||0)}/></label>;
 const on=s.enabled&&!isNew;
 return <>
  <section className={'wb-hero'+(on?' on':'')}>
   <div><h2>{on?t('Je proeflessen staan open'):t('Je proeflessen staan dicht')}</h2>
    <p>{on?t('Leerlingen kiezen op je website zelf een vrije tijd.'):t('Kijk je tijden hieronder na en zet ze open.')}</p>
    <ul><li>{fmtPrice(Math.round((parseFloat(price.replace(',','.'))||0)*100),s.currency||'EUR',locale())}</li><li>{t('{0} minuten',s.minutes)}</li>{waiting>0&&<li className="hot">{t('{0} nieuw',waiting)}</li>}</ul></div>
   <button type="button" role="switch" aria-checked={on} aria-label={t('Leerlingen kunnen op mijn website een proefles boeken')} className="wb-switch" disabled={busy} onClick={()=>void save(!on)}><span/></button>
  </section>
  {on&&setup&&(!setup.server||setup.mail!==true||(s.require_calendar&&!setup.calendar))&&<div className="notice"><ul className="wb-todo">
   {!setup.server&&<li>{t('De server mist een sleutel (SUPABASE_SECRET_KEY in Vercel). De boekingspagina werkt nog niet.')}</li>}
   {!setup.mail&&<li>{t('E-mail is nog niet ingesteld: jij en je leerlingen krijgen nog geen bericht bij een boeking.')}</li>}
   {setup.mail==='owner'&&<li>{t('Jij krijgt een mail bij elke boeking. Leerlingen krijgen nog geen mail: stuur ze zelf een bericht.')}</li>}
   {setup.server&&s.require_calendar&&!setup.calendar&&<li>{t('Je Preply-agenda is niet gekoppeld of niet leesbaar. Daarom staan er geen tijden op je website.')}</li>}</ul></div>}
  {children}
  <section className="panel wb-form"><h2>{t('Wanneer geef je proeflessen?')}</h2>
   <p className="muted small">{t('Lessen, Preply en geblokkeerde tijden gaan er vanzelf af.')} {s.buffer_minutes>0&&t('Voor en na elke proefles blijft {0} minuten vrij.',s.buffer_minutes)+' '}{t('Tijdzone')}: {s.timezone.replace(/_/g,' ')}</p>
   <div className="wb-days">{DAYS.map(d=><div key={d} className={s.week.some(w=>w.d===d)?'':'off'}><strong>{dayName(d)}</strong><Times label={dayName(d)} blocks={s.week.filter(w=>w.d===d)} onChange={b=>set('week',[...s.week.filter(w=>w.d!==d),...b.map(x=>({d,s:x.s,e:x.e}))])}/></div>)}</div>
   <h3>{t('Vrije dagen')}</h3>
   <div className="wb-times">{s.exceptions.map((x,i)=><span className="wb-time free" key={x.from+i}>{dateText(x.from)}{x.to!==x.from?' – '+dateText(x.to):''}{x.blocks.length?': '+showBlocks(x.blocks):''}<button type="button" aria-label={t('Verwijderen')+': '+dateText(x.from)} onClick={()=>set('exceptions',s.exceptions.filter((_,j)=>j!==i))}><X size={14}/></button></span>)}{!s.exceptions.length&&<span className="muted small">{t('Geen')}</span>}</div>
   <div className="wb-add"><input className="field" type="date" aria-label={t('Van')} value={day.from} onChange={e=>setDay({from:e.target.value,to:!day.to||day.to<e.target.value?e.target.value:day.to})}/> – <input className="field" type="date" aria-label={t('Tot en met')} value={day.to} min={day.from} onChange={e=>setDay({...day,to:e.target.value})}/>
    <button type="button" className="button small secondary" disabled={!day.from||day.to<day.from} onClick={()=>{set('exceptions',[...s.exceptions,{...day,blocks:[]}].sort((x,y)=>x.from.localeCompare(y.from)));setDay({from:'',to:''})}}><Plus size={14}/> {t('Vrij')}</button></div>
  </section>
  <section className="panel wb-form"><h2>{t('Prijs en betalen')}</h2>
   <label className="stack wb-price"><span className="label">{t('Prijs')} ({s.currency})</span><input className="field" inputMode="decimal" value={price} onChange={e=>{setPrice(e.target.value);setDirty(true);setMsg('')}}/></label>
   <label className="stack"><span className="label">{t('Zo kunnen leerlingen betalen (mag leeg)')}</span><textarea className="field" rows={2} maxLength={2000} value={s.payment_info} onChange={e=>set('payment_info',e.target.value)} placeholder={t('Bijvoorbeeld: je rekeningnummer en naam, of je vaste betaallink')}/><small className="muted">{t('Leeg? Dan staat er dat jij nog een bericht stuurt over het betalen.')}</small></label>
   <details className="agenda-more"><summary>{t('Meer opties')}</summary>
    <div className="wb-grid">{num('pay_hours',t('Uren om te betalen'))}{num('pay_before_hours',t('Uiterlijk betaald, uren voor de les'))}{num('min_notice_hours',t('Minimaal vooraf boeken (uren)'))}{num('max_days',t('Maximaal vooruit (dagen)'))}{num('change_hours',t('Gratis wijzigen tot (uren vooraf)'))}{num('minutes',t('Lesduur (minuten)'))}{num('buffer_minutes',t('Pauze voor en na de les (minuten)'))}{num('step_minutes',t('Starttijd elke … minuten'))}
     <label className="stack"><span className="label">{t('Valuta')}</span><input className="field" maxLength={3} value={s.currency} onChange={e=>set('currency',e.target.value.toUpperCase())}/></label>
     <label className="stack"><span className="label">{t('E-mailadres voor meldingen')}</span><input className="field" type="email" value={s.notify_email||''} placeholder={t('Je eigen account')} onChange={e=>set('notify_email',e.target.value)}/></label>
     <label className="stack"><span className="label">{t('Tijdzone van deze tijden')}</span><Sel className="field" value={s.timezone} onChange={e=>set('timezone',e.target.value)}>{(zones.includes(s.timezone)?zones:[s.timezone,...zones]).map(z=><option key={z} value={z}>{z.replace(/_/g,' ')}</option>)}</Sel></label>
     <label className="stack"><span className="label">{t('Naam in het webadres')}</span><input className="field" value={s.slug} maxLength={40} onChange={e=>set('slug',e.target.value.toLowerCase())}/></label></div>
    <small className="muted">{t('Deze naam koppelt je website aan jouw agenda. Verander hem daarna niet meer.')}</small>
    <label className="row small"><input type="checkbox" checked={s.require_calendar} onChange={e=>set('require_calendar',e.target.checked)}/> {t('Toon geen tijden als mijn Preply-agenda niet gekoppeld is (aanbevolen)')}</label>
   </details>
  </section>
  {(dirty||msg)&&<div className="wb-save" role="status"><span>{msg||t('Je hebt iets veranderd.')}</span>{dirty&&<button type="button" className="button" disabled={busy} onClick={()=>void save()}>{busy?t('Opslaan…'):t('Opslaan')}</button>}</div>}
 </>
}

export function WebsiteBookings(){
 const [list,setList]=useState<Booking[]|null>(null);const [cfg,setCfg]=useState<BookingSettings|null>(null);const [isNew,setIsNew]=useState(false);const [setup,setSetup]=useState<Setup|null>(null);const [msg,setMsg]=useState('');const [busy,setBusy]=useState('');
 const load=useCallback(async()=>{const db=supabase()!;const [l,c]=await Promise.all([db.rpc('booking_admin_list'),db.from('booking_settings').select('*').maybeSingle()]);
  if(l.error||c.error){setMsg(problem((l.error||c.error)!.message));setList([]);return}
  setList((l.data||[]) as Booking[]);setCfg(o=>(c.data as BookingSettings|null)||o||firstSettings());setIsNew(!c.data)},[]);
 const check=useCallback(()=>authFetch(supabase()!,'/api/booking-admin',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(x=>setSetup(x as Setup|null)).catch(()=>setSetup(null)),[]);
 useEffect(()=>{void load();void check()},[load,check]);
 /** e-mails and Google right away; what fails stays queued on the server */
 const follow=()=>authFetch(supabase()!,'/api/booking-admin',{method:'POST'}).catch(()=>null).then(()=>load());
 async function decide(b:Booking,a:'paid'|'decline'){
  if(a==='decline'&&!confirm(b.status==='confirmed'?t('Deze betaalde proefles annuleren? Het bedrag betaal je zelf terug.'):t('Deze reservering afwijzen? De tijd komt weer vrij.')))return;
  setBusy(b.id);setMsg('');const {error}=await supabase()!.rpc('booking_admin_decide',{p_id:b.id,p_action:a});setBusy('');if(error)setMsg(problem(error.message));await load();if(!error)void follow()}
 const tz=browserTimeZone(),now=Date.now();
 const open=(list||[]).filter(b=>b.status==='pending'||b.status==='reported'),next=(list||[]).filter(b=>b.status==='confirmed'&&Date.parse(b.ends_at)>now),old=(list||[]).filter(b=>!open.includes(b)&&!next.includes(b)).reverse();
 const later=!cfg?.payment_info||cfg.payment_info===PAY_LATER;
 const rows=(l:Booking[])=><ul className="wb-list">{l.map(b=><Row key={b.id} b={b} tz={tz} later={later} busy={busy===b.id} onDecide={(x,a)=>void decide(x,a)}/>)}</ul>;
 const lists=<>
  {open.length>0&&<section><h2 className="sec-h">{t('Wacht op jou')}</h2>{rows(open)}</section>}
  {next.length>0&&<section><h2 className="sec-h">{t('Komende proeflessen')}</h2>{rows(next)}</section>}
  {!open.length&&!next.length&&<p className="wb-empty"><CalendarHeart size={20} aria-hidden/> {t('Nog geen boekingen. Zodra iemand boekt, zie je hier de naam, het niveau en de tijd.')}</p>}
  {old.length>0&&<details className="panel"><summary>{t('Eerdere proeflessen ({0})',old.length)}</summary>{rows(old)}</details>}</>;
 return <div className="wb">
  <div className="page-head ph tone-blue"><PageIcon icon={Globe}/><div><h1>{t('Proeflessen')}</h1></div></div>
  {msg&&<p className="notice" role="alert">{msg}</p>}
  {!list?<div className="loader small"/>:cfg?<Settings initial={cfg} isNew={isNew} setup={setup} waiting={open.length} onSaved={()=>{void load();void check()}}>{lists}</Settings>:null}
 </div>
}
